# /src/core/orchestrator.py

import time
import json
import re
import logging
from dataclasses import dataclass, field
from typing import List, Dict, Any
from src.core.agents import Evidence, AgentResponse

from .agents import (
    RiskAnalysisAgent,
    MechanismExpert,
    EvidenceEvaluator,
    ConsensusBuilder,
    GapIdentifier,
    VisualDataAgent
)

from pymongo import MongoClient
from PIL import Image
import io
import base64

import os
from dotenv import load_dotenv
logger = logging.getLogger(__name__)
load_dotenv()

@dataclass
class SynthesizedAnswer:
    answer: str
    reasoning: str  # New field for reasoning steps
    key_findings: List[str]
    evidence_summary: List[Evidence]
    contradictions: List[Dict[str, Any]]
    confidence_score: float
    knowledge_gaps: List[str]
    citations: List[str]
    agent_contributions: Dict[str, AgentResponse]
    relevant_tables: List[Dict[str, Any]] = field(default_factory=list)
    relevant_figures: List[Dict[str, Any]] = field(default_factory=list)


class MultiAgentOrchestrator:
    def __init__(self, groq_client, neo4j_driver):
        self.groq_client = groq_client
        self.neo4j_driver = neo4j_driver
        self.agents = {
            'risk_analyst': RiskAnalysisAgent(groq_client, neo4j_driver),
            'mechanism_expert': MechanismExpert(groq_client, neo4j_driver),
            'evidence_evaluator': EvidenceEvaluator(groq_client, neo4j_driver),
            'consensus_builder': ConsensusBuilder(groq_client, neo4j_driver),
            'gap_identifier': GapIdentifier(groq_client, neo4j_driver),
            'visual_data_agent': VisualDataAgent(groq_client, neo4j_driver)
        }
        logger.info(f"Initialized MultiAgentOrchestrator with {len(self.agents)} agents.")

    def _gaurdrail_agent(self, messages: List[Dict[str, str]]) -> int:
        """
        Check if the last user message is scientific.
        Returns 1 if scientific, 0 if not.
        """
        try:
            # Get the last user message
            user_message = ""
            for msg in reversed(messages):
                if msg.get('role') == 'user':
                    user_message = msg.get('content', '')
                    break
            
            if not user_message:
                return 0
            
            response = self.groq_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {
                        "role": "system", 
                        "content": "You are a guardrail agent. Check if the user query is related to science, space, NASA, astronomy, physics, or scientific research. Respond with ONLY '1' if it is scientific, or ONLY '0' if it is not scientific. No other text."
                    },
                    {
                        "role": "user",
                        "content": f"Is this a scientific question? '{user_message}'\n\nRespond with only 1 or 0."
                    }
                ],
                temperature=0,
                max_tokens=5
            )
            
            result = response.choices[0].message.content.strip()
            
            print(f"Guardrail result: {result}")
            
            # Extract first digit
            if '1' in result:
                return 1
            elif '0' in result:
                return 0
            else:
                return 0  # Default to reject if unclear
                
        except Exception as e:
            logger.error(f"Guardrail check failed: {e}")
            return 0  # Default to reject on error
    
    def llm_reason(self, prompt: str, temperature: float = 0.1) -> str:
        try:
            response = self.groq_client.chat.completions.create(
                model="openai/gpt-oss-120b",
                messages=[
                    {"role": "system", "content": "You are a NASA science communicator synthesizing expert reports."},
                    {"role": "user", "content": prompt}
                ],
                temperature=temperature,
                max_tokens=1500
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"Orchestrator LLM reasoning failed: {e}")
            return "Unable to synthesize the final answer."

    def reasoning_llm_synthesize(self, prompt: str, temperature: float = 0.2) -> Dict[str, str]:
        """
        Reasoning LLM for final synthesis - uses gpt-oss-20b with thinking capability
        Returns both the reasoning and the final answer
        """
        try:
            response = self.groq_client.chat.completions.create(
                model="openai/gpt-oss-20b",
                messages=[
                    {"role": "system", "content": "You are a NASA science communicator synthesizing expert reports. Think through your synthesis step-by-step before providing the final answer."},
                    {"role": "user", "content": prompt}
                ],
                temperature=temperature,
                max_tokens=2500,
            )
            
            full_response = response.choices[0].message.content.strip()
            
            result = {
                'reasoning': response.choices[0].message.reasoning,
                'answer': full_response
            }

            return result
        
        except Exception as e:
            logger.error(f"Reasoning LLM synthesis failed: {e}")
            return {
                'reasoning': "Error in reasoning process.",
                'answer': "Unable to synthesize the final answer."
            }
    
    def _summarize_conversation_context(self, messages: List[Dict[str, str]]) -> str:
        """
        Summarize the last 5 messages for context
        """
        if not messages or len(messages) == 0:
            return ""
        
        # Get last 5 messages (or fewer if not available)
        recent_messages = messages[-5:] if len(messages) >= 5 else messages
        
        context_parts = []
        for msg in recent_messages:
            role = msg.get('role', 'unknown')
            content = msg.get('content', '')
            context_parts.append(f"{role.upper()}: {content[:200]}...")  # Truncate long messages
        
        context_summary = "\n".join(context_parts)
        
        # Use LLM to create a concise summary
        summary_prompt = f"""Summarize this conversation history into 2-3 key points that are relevant for answering scientific questions:

{context_summary}

Provide a brief summary focusing on:
1. Main topics discussed
2. Key findings or information shared
3. Any specific focus areas or concerns

Keep it under 150 words."""

        try:
            summary = self.llm_reason(summary_prompt, temperature=0.1)
            return summary
        except Exception as e:
            logger.error(f"Failed to summarize context: {e}")
            return "Previous conversation context unavailable."

    def query(self, messages: List[Dict[str, str]]) -> dict:
        """
        Process query with conversation context
        messages: List of conversation messages in format [{"role": "user/assistant", "content": "..."}]
        """
        # Extract the current question from the last user message
        current_question = None
        for msg in reversed(messages):
            if msg.get('role') == 'user':
                current_question = msg.get('content')
                break
        
        if not current_question:
            logger.error("No user question found in messages")
            return None
        
        print(f"\nQuery: {current_question}\n")
        
        # Get conversation context summary (excluding current question)
        context_messages = messages[:-1] if len(messages) > 1 else []
        context_summary = self._summarize_conversation_context(context_messages)
        
        if context_summary:
            print(f"Using conversation context: {context_summary[:100]}...\n")
        
        start_time = time.time()
        agent_responses = {}
        all_evidence = []
        all_findings = []
        all_gaps = []

        # Add context to question for agents
        contextualized_question = current_question
        if context_summary:
            contextualized_question = f"""Previous conversation context:
{context_summary}

Current question: {current_question}"""

        gaurdrail_pass = self._gaurdrail_agent(messages)

        if not gaurdrail_pass:
            return SynthesizedAnswer(
                answer='I am a scientific agent, please ask relevant questions only',
                key_findings=[],
                evidence_summary=[],
                reasoning=[],
                contradictions=[],
                confidence_score=[],
                knowledge_gaps=[],
                citations=[],
                agent_contributions=[],
                relevant_tables=[],
                relevant_figures=[]
        )

        primary_agents = [name for name in self.agents if name != 'visual_data_agent']
        for name in primary_agents:
            response = self.agents[name].analyze(contextualized_question)
            agent_responses[name] = response
            all_evidence.extend(response.evidence)
            all_findings.extend(response.findings)
            all_gaps.extend(response.knowledge_gaps)
            print(f"✓ {response.agent_name} finished with {len(response.findings)} findings")

        # Use reasoning LLM for synthesis
        synthesis_result = self._synthesize_answer(current_question, agent_responses, context_summary)
        final_answer = synthesis_result['answer']
        reasoning_steps = synthesis_result['reasoning']
        
        key_entities = self._extract_entities_from_text(current_question)
        key_findings = self._extract_key_findings(all_findings)
        
        visual_response = self.agents['visual_data_agent'].analyze(current_question, key_entities=key_entities)
        agent_responses['visual_data_agent'] = visual_response
        print(f"✓ {visual_response.agent_name} finished")

        avg_conf = sum(resp.confidence_score for resp in agent_responses.values()) / len(agent_responses)

        result = SynthesizedAnswer(
            answer=final_answer,
            reasoning=reasoning_steps,  # Add reasoning to result
            key_findings=key_findings,
            evidence_summary=all_evidence,
            contradictions=[],
            confidence_score=sum(r.confidence_score for r in agent_responses.values()) / len(agent_responses),
            knowledge_gaps=sorted(list(set(all_gaps))),
            citations=sorted(list(set(ev.source for ev in all_evidence if ev.source and ev.source != 'unknown'))),
            agent_contributions=agent_responses,
            relevant_tables=visual_response.supplemental_data.get('tables', []),
            relevant_figures=visual_response.supplemental_data.get('figures', [])
        )

        elapsed_time = time.time() - start_time
        print(f"Processing time: {elapsed_time:.2f}s")
        return result

    def _synthesize_answer(self, question: str, agent_responses: dict, context_summary: str = "") -> Dict[str, str]:
        """
        Synthesize answer using reasoning LLM
        Returns dict with 'reasoning' and 'answer' keys
        """
        context = ""
        if context_summary:
            context += f"CONVERSATION CONTEXT:\n{context_summary}\n\n"
        
        context += f"CURRENT QUESTION: {question}\n\n"
        context += "AGENT REPORTS:\n"
        
        for name, response in agent_responses.items():
            if name != 'visual_data_agent':  # Skip visual agent for synthesis
                context += f"--- {response.agent_name} REPORT ---\n"
                context += "\n".join(f"- {f}" for f in response.findings[:5]) + "\n\n"
        
        prompt = f"""Synthesize the following expert reports into a comprehensive answer. 

{context}

Instructions:
1. Consider the conversation context if provided
2. Integrate findings from all expert reports
3. Provide a clear, well-structured answer
4. Explain how you're weighing different reports and integrating the information

[Your final synthesized answer here]"""
        
        return self.reasoning_llm_synthesize(prompt, temperature=0.2)

    def _extract_entities_from_text(self, text: str) -> list:
        genes = re.findall(r'\b([A-Z]{2,}[A-Z0-9]*)\b', text)
        keywords = re.findall(r'\b(microgravity|radiation|bone|muscle|cardiovascular|density|loss)\b', text.lower())
        return list(set(genes + keywords))[:5]

    def _extract_key_findings(self, findings: list) -> list:
        unique_findings = list(set(findings))
        return unique_findings[:5]
    
    def format_output(self, result: SynthesizedAnswer, elapsed_time: float) -> Dict:
        """
        Format output by collecting only the fields needed, 
        fetching top relevant table and figure data if needed.
        """
        # Setup MongoDB connection
        MONGO_URI = os.getenv("MONGO_URI")
        client = MongoClient(MONGO_URI)
        db = client['nasa_papers']
        papers = db['papers']

        # Directly assign required output fields (including reasoning)
        filtered_output = {
            'answer': result.answer,
            'reasoning': result.reasoning,  # Include reasoning in output
            'key_findings': result.key_findings,
            'evidence_summary': result.evidence_summary,
            'contradictions': result.contradictions,
            'confidence_score': result.confidence_score,
            'knowledge_gaps': result.knowledge_gaps,
            'citations': result.citations,
            'agent_contributions': result.agent_contributions
        }

        # Find the top relevant table and figure, if available
        top_table = next((t for t in getattr(result, 'relevant_tables', []) if t.get('relevance_score', 0) > 0), None)
        top_figure = next((f for f in getattr(result, 'relevant_figures', []) if f.get('relevance_score', 0) > 0), None)

        # Attach most relevant table data if found
        if top_table:
            paper_doc = papers.find_one({'_id': top_table['source']})
            table_doc = None
            if paper_doc and 'tables' in paper_doc:
                for tbl in paper_doc['tables']:
                    if tbl.get('table_name').split(".")[0] == top_table['filename'].split(".")[0]:
                        table_doc = tbl
                        filtered_output['relevant_tables'] = [tbl]
                        break
                if table_doc and table_doc.get('table_json'):
                    filtered_output['relevant_tables'][0]['table_json'] = table_doc['table_json']

        # Attach most relevant figure data if found
        if top_figure:
            paper_doc = papers.find_one({'_id': top_figure['source']})
            figure_doc = None
            if paper_doc and 'images' in paper_doc:
                for fig in paper_doc['images']:
                    if fig.get('fig_name') == f"{'_'.join(top_figure['item_id'].split('_')[1:])}.jpg" and fig.get('image'):
                        figure_doc = fig
                        filtered_output['relevant_figures'] = [top_figure]
                        break
                if figure_doc and figure_doc.get('image'):
                    img = Image.open(io.BytesIO(figure_doc['image']))
                    buffered = io.BytesIO()
                    img.save(buffered, format="JPEG")
                    encoded_img = base64.b64encode(buffered.getvalue()).decode('utf-8')
                    filtered_output['relevant_figures'][0]['base64_image'] = encoded_img

        return SynthesizedAnswer(**filtered_output)