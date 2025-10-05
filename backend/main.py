from fastapi import FastAPI, UploadFile, File, Form
from fastapi import APIRouter, HTTPException

# Import the orchestrator from core
from src.core.orchestrator import MultiAgentOrchestrator
from src.core.config import Config
from src.core.utils import save_results, render_output
import logging

from groq import Groq
from neo4j import GraphDatabase
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from groq import Groq
from dotenv import load_dotenv
import os
import json
import random
import time
import base64

from src.core.agents import ImageToTextAgent
from src.core.graph_query import NaturalLanguageGraphQuery

# Load environment variables
load_dotenv()

router = APIRouter()

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

NEO4J_URI = Config.NEO4J_URI
NEO4J_USER = Config.NEO4J_USER
NEO4J_PASSWORD = Config.NEO4J_PASSWORD

MAX_HISTORY = 5

try:
    GROQ_API_KEY = Config.GROQ_API_KEY
    groq_client = Groq(api_key=GROQ_API_KEY)
except Exception as e:
    logger.error(f"Failed to initialize Groq: {e}")
    raise

try:
    neo4j_driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
    neo4j_driver.verify_connectivity()
    logger.info("Neo4j connection established")
except Exception as e:
    logger.error(f"Failed to connect to Neo4j: {e}")
    raise

app = FastAPI(title="NASA Research Chatbot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

JSON_FILE = "conversation_store.json"

# In-memory store for conversation history
if os.path.exists(JSON_FILE):
    with open(JSON_FILE, "r") as f:
        conversation_history = json.load(f)
else:
    conversation_history = {}

# Request body for the chatbot
class ChatRequest(BaseModel):
    message: str = Form(...)
    userId: Optional[str] = Form(None)
    image: Optional[UploadFile] = File(None)

orchestrator = MultiAgentOrchestrator(groq_client, neo4j_driver)

@app.get("/")
def helloWorld():
    return "APP IS UP"

@app.post("/chat/")
async def chat(
    message: str = Form(...),
    userId: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None)):

    start_time = time.time()
    
    # Generate userId if not provided
    if not userId:
        userId = str(random.randint(10000, 99999))
        logger.info(f"Generated new userId: {userId}")

    # Get conversation history for this user
    messages = conversation_history.get(userId, [])
    logger.info(f"Retrieved {len(messages)} previous messages for user {userId}")
    
    # Handle image if provided
    if image:
        logger.info(f"Processing uploaded image: {image.filename}")
        img_bytes = await image.read()
        img_b64 = base64.b64encode(img_bytes).decode("utf-8")
        image_text_agent = ImageToTextAgent(groq_client)
        
        image_description = image_text_agent.reason({
            "type": "image_url",
            "image_url": {"url": f"data:image/jpeg;base64,{img_b64}"}
        })
        
        logger.info(f"Image description generated: {image_description[:100]}...")
        message += f"\n\nThere is an image attached with this query. The caption of the image is: {image_description}. Use this along with the text provided to answer the question."
    
    # Append current user message
    messages.append({"role": "user", "content": message})
    logger.info(f"Current conversation has {len(messages)} messages (including current)")

    messages = messages[-MAX_HISTORY:]
    
    # Pass full message history to orchestrator
    result = orchestrator.query(messages)

    elapsed = time.time() - start_time

    # Format the output
    filtered_json = orchestrator.format_output(result, elapsed_time=elapsed)
    
    logger.info(f"Generated answer with reasoning ({len(filtered_json.reasoning)} chars)")
    filtered_ANSWER = filtered_json.answer
    reasoning_output = filtered_json.reasoning

    # Append assistant response (just the answer, not reasoning)
    messages.append({"role": "assistant", "content": filtered_ANSWER})
    
    # Update conversation history
    conversation_history[userId] = messages
    SAVE_CONVO()
    
    logger.info(f"Saved conversation history for user {userId} ({len(messages)} total messages)")

    # Save results for debugging
    save_results(result)
    save_results(filtered_json, filename='filtered_output.json')

    # Prepare response with reasoning visible to user
    response_data = {
        "answer": filtered_ANSWER,
        "reasoning": reasoning_output,  # Include reasoning in response
        "key_findings": filtered_json.key_findings,
        "evidence_summary": [
            {
                "claim": ev.claim if hasattr(ev, 'claim') else (ev.text if hasattr(ev, 'text') else str(ev)),
                "source": ev.source if hasattr(ev, 'source') else 'unknown',
                "confidence": ev.confidence if hasattr(ev, 'confidence') else (ev.relevance_score if hasattr(ev, 'relevance_score') else 0.0),
                "evidence_type": ev.evidence_type if hasattr(ev, 'evidence_type') else 'unknown'
            } for ev in filtered_json.evidence_summary
        ],
        "confidence_score": filtered_json.confidence_score,
        "knowledge_gaps": filtered_json.knowledge_gaps,
        "citations": filtered_json.citations,
        "relevant_tables": filtered_json.relevant_tables if hasattr(filtered_json, 'relevant_tables') else [],
        "relevant_figures": filtered_json.relevant_figures if hasattr(filtered_json, 'relevant_figures') else [],
        "processing_time": elapsed
    }

    return {"reply": response_data, "userId": userId}


@app.post("/reset_conversation/")
async def reset_conversation(userId: str = Form(...)):
    """Reset conversation history for a specific user"""
    if userId in conversation_history:
        del conversation_history[userId]
        SAVE_CONVO()
        logger.info(f"Reset conversation history for user {userId}")
        return {"message": f"Conversation history reset for user {userId}"}
    else:
        logger.warning(f"No conversation history found for user {userId}")
        return {"message": f"No conversation history found for user {userId}"}


@app.get("/conversation_history/{userId}")
async def get_conversation_history(userId: str):
    """Get conversation history for a specific user"""
    messages = conversation_history.get(userId, [])
    return {
        "userId": userId,
        "message_count": len(messages),
        "messages": messages
    }

@app.get("/getUserIds")
async def getAllUsers():
     with open(JSON_FILE, "r") as f:
        conversation_history = json.load(f)
        return {"keys" : list(conversation_history.keys())} 
     

@app.delete("/deleteUserId/{userId}")
async def deleteUser(userId: str):
    # Load existing conversation history
    with open(JSON_FILE, "r") as f:
        conversation_history = json.load(f)
    
    # Check if userId exists
    if userId not in conversation_history:
        return {"details": f"userId {userId} doesn't exist"}
    
    # Delete the userId
    conversation_history.pop(userId, None)
    
    # Save back to the JSON file
    with open(JSON_FILE, "w") as f:
        json.dump(conversation_history, f, indent=2)
    
    return {"details": f"Deleted userId {userId} successfully"}

# --- Graph Query Endpoint ---

@app.post("/graph_query", response_model=dict)
async def graph_query_endpoint(query: str = Form(...)):
    """Endpoint to execute natural language graph queries."""
    try:
        graph_system = NaturalLanguageGraphQuery(groq_client, neo4j_driver)
        result = graph_system.query(query)
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def SAVE_CONVO():
    """Save conversation history to JSON file"""
    try:
        with open(JSON_FILE, "w") as f:
            json.dump(conversation_history, f, indent=2)
        logger.info("Conversation history saved to file")
    except Exception as e:
        logger.error(f"Failed to save conversation history: {e}")