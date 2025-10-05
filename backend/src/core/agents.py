# /src/core/agents.py

from dataclasses import dataclass, field
from typing import Dict, List, Any
import logging

# Initialize logger
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== DATA MODELS ====================

@dataclass
class Evidence:
    claim: str
    source: str
    confidence: float
    supporting_data: Dict[str, Any]
    evidence_type: str

@dataclass
class AgentResponse:
    agent_name: str
    findings: List[str]
    evidence: List[Evidence]
    cypher_queries: List[str]
    reasoning_path: List[Dict[str, Any]]
    confidence_score: float
    knowledge_gaps: List[str]
    supplemental_data: Dict[str, Any] = field(default_factory=dict)

# ==================== AGENT CLASSES ====================

class BaseAgent:
    
    def __init__(self, name: str, expertise: str, groq_client, neo4j_driver):
        self.name = name
        self.expertise = expertise
        self.groq_client = groq_client
        self.neo4j_driver = neo4j_driver

    def execute_cypher(self, query: str, params: dict = None) -> List[Dict[str, Any]]:
       
        try:
            with self.neo4j_driver.session() as session:
                result = session.run(query, params)
                return [dict(record) for record in result]
        except Exception as e:
            logger.error(f"{self.name} query failed: {e}")
            return []

    def llm_reason(self, prompt: str, temperature: float = 0.1) -> str:
       
        try:
            response = self.groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": f"You are {self.name}, a NASA specialist in {self.expertise}."},
                    {"role": "user", "content": prompt}
                ],
                temperature=temperature,
                max_tokens=1500
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"{self.name} LLM reasoning failed: {e}")
            return ""

    def analyze(self, question: str, **kwargs) -> AgentResponse:
        raise NotImplementedError


class ImageToTextAgent():

    def __init__(self, groq_client) -> None:

        self.groq_client = groq_client

    def reason(self, image, temperature = 0.1):
        try:
            response = self.groq_client.chat.completions.create(
                model="meta-llama/llama-4-maverick-17b-128e-instruct",
                messages=[
                    {
                        "role": "system", 
                        "content": """You are an image description specialist that generates comprehensive textual descriptions of images for downstream models that cannot process visual input.

                        Your task is to provide a detailed, structured description of the image that captures all essential visual information. Focus on the following aspects:

                        1. **Main Subject(s)**: Identify and describe the primary subjects, objects, or focal points
                        2. **Visual Details**: Include colors, textures, shapes, sizes, and spatial relationships
                        3. **Context & Setting**: Describe the environment, background, and overall scene composition
                        4. **Actions & Interactions**: Note any activities, movements, or relationships between elements
                        5. **Text Content**: Transcribe any visible text, labels, or written content exactly as it appears
                        6. **Style & Quality**: Describe the image type (photo, illustration, diagram, etc.), lighting, perspective, and visual style

                        Structure your description clearly and be specific with details. Avoid subjective interpretations or assumptions about information not visible in the image. Prioritize factual, observable elements that would enable another model to understand the image content accurately."""
                        },
                        {
                            "role": "user",
                            "content": [image]
                        }
                ],
                temperature=temperature,
                max_tokens=1500
            )
            return response.choices[0].message.content.strip()
        
        except Exception as e:
            logger.error(f"Image LLM reasoning failed: {e}")
            return ""

class RiskAnalysisAgent(BaseAgent):
    # ...existing code...
    def __init__(self, groq_client, neo4j_driver) -> None:
        super().__init__(
            "Risk Analysis Agent",
            "health risks, mission safety, and physiological impacts",
            groq_client,
            neo4j_driver
        )

    def analyze(self, question: str, **kwargs) -> AgentResponse:
        logger.info(f"🎯 {self.name} analyzing: {question}")
        queries, findings, evidence, reasoning_path = [], [], [], []

        query1 = """
        MATCH (p:Paper)-[:IDENTIFIES_RISK]->(hr:HealthRisk)
        RETURN hr.description as risk,
               hr.mission_relevance as relevance,
               p.pmc_id as source
        LIMIT 20
        """

        queries.append(query1)
        risks = self.execute_cypher(query1)
        
        if risks:
            reasoning_path.append({"step": "Identified health risks", "count": len(risks)})

            for r in risks:
                findings.append(f"Health risk identified: {r['risk']} (Relevance: {r.get('relevance', 'N/A')})")
                evidence.append(Evidence(claim=r['risk'], source=r.get('source', 'unknown'), confidence=0.9, supporting_data={'relevance': r.get('relevance')}, evidence_type='experimental'))

        if findings:
            synthesis_prompt = f"Based on these findings about health risks from NASA research, provide a concise analysis relevant to the question: '{question}'.\n\nFINDINGS:\n- " + "\n- ".join(findings)
            synthesis = self.llm_reason(synthesis_prompt)
            findings.insert(0,synthesis)

        return AgentResponse(agent_name=self.name, findings=findings, evidence=evidence, cypher_queries=queries, reasoning_path=reasoning_path, confidence_score=0.8, knowledge_gaps=[])


class MechanismExpert(BaseAgent):
    def __init__(self, groq_client, neo4j_driver):
        super().__init__(
            "Mechanism Expert",
            "molecular mechanisms and genetic pathways",
            groq_client,
            neo4j_driver
        )

    def analyze(self, question: str, **kwargs) -> AgentResponse:
        logger.info(f"🧬 {self.name} analyzing: {question}")
        findings, evidence, queries, reasoning_path = [], [], [], []
        query1 = """
        MATCH (p:Paper)-[:DESCRIBES_EXPERIMENT]->(e:Experiment)-[:IDENTIFIED_GENE]->(g:Gene)
        MATCH (e)-[:EXPOSED_TO]->(c:Condition)
        RETURN g.symbol as gene,
               g.context as context,
               c.type as condition,
               count(p) as mention_count,
               collect(DISTINCT p.pmc_id)[0] as source
        ORDER BY mention_count DESC
        LIMIT 15
        """
        queries.append(query1)
        genes = self.execute_cypher(query1)

        if genes:
            reasoning_path.append({"step": "Identified key genes from experiments", "count": len(genes)})
            for gene in genes:
                findings.append(f"Gene {gene.get('gene')} implicated in {gene.get('context')} under {gene.get('condition')} conditions.")
                evidence.append(Evidence(claim=f"{gene.get('gene')} involved in space adaptation", source=gene.get('source', 'unknown'), confidence=0.85, supporting_data={'mentions': gene.get('mention_count')}, evidence_type='experimental'))

        if findings:
            synthesis_prompt = f"Based on these molecular findings, explain the key biological mechanisms relevant to the question: '{question}'.\n\nFINDINGS:\n- " + "\n- ".join(findings)
            synthesis = self.llm_reason(synthesis_prompt)
            findings.insert(0, synthesis)

        return AgentResponse(agent_name=self.name, findings=findings, evidence=evidence, cypher_queries=queries, reasoning_path=reasoning_path, confidence_score=0.85, knowledge_gaps=[])


class EvidenceEvaluator(BaseAgent):
    def __init__(self, groq_client, neo4j_driver):
        super().__init__(
            "Evidence Evaluator",
            "statistical analysis and evidence quality",
            groq_client,
            neo4j_driver
        )

    def analyze(self, question: str, **kwargs) -> AgentResponse:
        logger.info(f"📊 {self.name} analyzing: {question}")
        findings, evidence, queries, reasoning_path = [], [], [], []

        query1 = """
        MATCH (p:Paper)-[:DESCRIBES_EXPERIMENT]->(e:Experiment)-[:PRODUCED_FINDING]->(f:Finding)
        WHERE f.p_value <> 'not reported' AND f.p_value <> ''
        RETURN f.description as finding,
               f.magnitude as magnitude,
               f.p_value as p_value,
               f.confidence_interval as ci,
               e.sample_size as sample_size,
               p.pmc_id as source
        ORDER BY f.p_value
        LIMIT 15
        """
        queries.append(query1)
        significant_findings = self.execute_cypher(query1)

        if significant_findings:
            reasoning_path.append({"step": "Identified statistically significant findings", "count": len(significant_findings)})
            for sf in significant_findings:
                findings.append(f"Significant finding: {sf.get('finding')} (p={sf.get('p_value')})")
                evidence.append(Evidence(claim=sf.get('finding'), source=sf.get('source', 'unknown'), confidence=0.95, supporting_data={'p_value': sf.get('p_value'), 'sample_size': sf.get('sample_size')}, evidence_type='experimental'))

        if findings:
            synthesis_prompt = f"Based on this statistical evidence, what can we confidently conclude regarding the question: '{question}'?\n\nEVIDENCE:\n- " + "\n- ".join(findings)
            synthesis = self.llm_reason(synthesis_prompt)
            findings.insert(0, synthesis)

        return AgentResponse(agent_name=self.name, findings=findings, evidence=evidence, cypher_queries=queries, reasoning_path=reasoning_path, confidence_score=0.9, knowledge_gaps=[])


class ConsensusBuilder(BaseAgent):
    """Specializes in finding agreement and contradictions across studies"""

    def __init__(self, groq_client, neo4j_driver):
        super().__init__(
            name="Consensus Builder",
            expertise="cross-study analysis, contradiction detection, and consensus identification",
            groq_client=groq_client,
            neo4j_driver=neo4j_driver
        )

    def analyze(self, question: str, **kwargs) -> AgentResponse:
        logger.info(f"🔍 {self.name} analyzing: {question}")
        findings, evidence, queries, reasoning_path = [], [], [], []

        query1 = """
        MATCH (p1:Paper)-[:DESCRIBES_EXPERIMENT]->(e1:Experiment)-[:STUDIED_ORGANISM]->(o:Organism),
              (p2:Paper)-[:DESCRIBES_EXPERIMENT]->(e2:Experiment)-[:STUDIED_ORGANISM]->(o)
        WHERE elementId(p1) < elementId(p2)
        MATCH (e1)-[:PRODUCED_FINDING]->(f1:Finding),
              (e2)-[:PRODUCED_FINDING]->(f2:Finding)
        WHERE f1.direction <> 'unknown' AND f1.direction = f2.direction
        RETURN o.species as organism,
               f1.direction as consensus_direction,
               count(*) as supporting_studies
        ORDER BY supporting_studies DESC
        LIMIT 5
        """
        queries.append(query1)
        consensus = self.execute_cypher(query1)
        if consensus:
            reasoning_path.append({"step": "Found consensus across studies", "count": len(consensus)})
            for c in consensus:
                findings.append(f"Consensus found: {c['supporting_studies']} studies agree on a '{c['consensus_direction']}' effect in {c['organism']}.")

        if findings:
            findings.insert(0, "Analysis of multiple studies reveals areas of scientific consensus.")

        return AgentResponse(agent_name=self.name, findings=findings, evidence=evidence, cypher_queries=queries, reasoning_path=reasoning_path, confidence_score=0.8, knowledge_gaps=[])


class GapIdentifier(BaseAgent):
    """Specializes in finding research gaps and unexplored areas"""

    def __init__(self, groq_client, neo4j_driver):
        super().__init__(
            name="Gap Identifier",
            expertise="research gap analysis and future research directions",
            groq_client=groq_client,
            neo4j_driver=neo4j_driver
        )

    def analyze(self, question: str, **kwargs) -> AgentResponse:
        logger.info(f"🔬 {self.name} analyzing: {question}")
        findings, gaps, queries, reasoning_path = [], [], [], []

        query1 = """
        MATCH (o:Organism), (c:Condition)
        WHERE o.species IN ['Homo sapiens', 'Mus musculus'] AND c.type IN ['microgravity', 'radiation']
        AND NOT EXISTS ((o)<-[:STUDIED_ORGANISM]-(:Experiment)-[:EXPOSED_TO]->(c))
        RETURN o.species as organism, c.type as condition
        LIMIT 10
        """
        queries.append(query1)
        unstudied = self.execute_cypher(query1)
        if unstudied:
            reasoning_path.append({"step": "Identified unstudied organism-condition pairs", "count": len(unstudied)})
            for us in unstudied:
                gap = f"Research gap: No studies found on {us['organism']} under {us['condition']}."
                gaps.append(gap)

        if gaps:
            findings.append(f"Identified {len(gaps)} potential research gaps.")
            findings.extend(gaps)

        return AgentResponse(agent_name=self.name, findings=findings, evidence=[], cypher_queries=queries, reasoning_path=reasoning_path, confidence_score=0.75, knowledge_gaps=gaps)


class VisualDataAgent(BaseAgent):
    """Finds and ranks supporting tables and figures from the knowledge graph."""

    def __init__(self, groq_client, neo4j_driver):
        super().__init__(
            "Visual Data Agent",
            "retrieving and ranking relevant tables and figures based on key entities",
            groq_client,
            neo4j_driver
        )

    def _score_relevance(self, item: Dict[str, Any], entities: List[str], text_key: str) -> int:
        """Scores relevance based on keyword count in a given text field."""
        score = 0
        text_content = ""
        if isinstance(item.get(text_key), list):
            text_content = " ".join(item.get(text_key, [])).lower()
        elif isinstance(item.get(text_key), str):
            text_content = item.get(text_key, "").lower()

        for entity in entities:
            score += text_content.count(entity.lower())
        return score

    def analyze(self, question: str, key_entities: List[str], **kwargs) -> AgentResponse:
        logger.info(f"🖼️ {self.name} searching for visuals related to: {key_entities}")
        queries = []

        if not key_entities:
            return AgentResponse(agent_name=self.name, findings=["No key entities provided for visual search."], evidence=[], cypher_queries=[], reasoning_path=[], confidence_score=1.0, knowledge_gaps=[])

        query = """
        MATCH (p:Paper)-[:CONTAINS_TABLE]->(t:Table)
        WHERE t.filename IS NOT NULL
        RETURN p.pmc_id AS source,
               t.id AS item_id,
               'Table' AS item_type,
               t.key_findings AS details,
               t.filename AS filename
        UNION
        MATCH (p:Paper)-[:CONTAINS_FIGURE]->(f:Figure)
        RETURN p.pmc_id AS source,
               f.id AS item_id,
               'Figure' AS item_type,
               f.caption AS details,
               null AS filename
        """
        queries.append(query)
        results = self.execute_cypher(query)

        tables = [item for item in results if item['item_type'] == 'Table']
        figures = [item for item in results if item['item_type'] == 'Figure']

        # Score and sort tables
        for table in tables:
            table['relevance_score'] = self._score_relevance(table, key_entities, 'details')
        tables.sort(key=lambda x: x['relevance_score'], reverse=True)

        # Score and sort figures
        for figure in figures:
            figure['relevance_score'] = self._score_relevance(figure, key_entities, 'details')
        figures.sort(key=lambda x: x['relevance_score'], reverse=True)

        findings = []
        if tables and tables[0]['relevance_score'] > 0:
            findings.append(f"Found a highly relevant table with a relevance score of {tables[0]['relevance_score']}.")
        if figures and figures[0]['relevance_score'] > 0:
            findings.append(f"Found a highly relevant figure with a relevance score of {figures[0]['relevance_score']}.")

        return AgentResponse(
            agent_name=self.name, findings=findings, evidence=[], cypher_queries=queries,
            reasoning_path=[{"step": "Searched and ranked visual data"}],
            confidence_score=0.95, knowledge_gaps=[],
            supplemental_data={'tables': tables, 'figures': figures}
        )