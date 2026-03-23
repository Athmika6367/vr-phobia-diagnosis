import os
import json
import chromadb
from groq import Groq
from dotenv import load_dotenv

# Load variables from .env if present
load_dotenv()

class RAGEngine:
    def __init__(self, db_path="./chroma_db"):
        self.chroma_client = chromadb.PersistentClient(path=db_path)
        self.collection = self.chroma_client.get_or_create_collection(name="medical_research")

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            print("[!] WARNING: GROQ_API_KEY not found in environment. Please check your .env file.")
            self.groq_client = None
        else:
            self.groq_client = Groq(api_key=api_key)

        # Always seed or update to ensure real research data is present
        self._seed_medical_research()

    def _seed_medical_research(self):
        """Seed the ChromaDB with real-world psychological research snippets."""
        research_data = [
            # Heights (Acrophobia)
            {
                "id": "res_heights_1",
                "text": "Research indicates that acrophobia is characterized by significant physiological arousal, including tachycardia and increased skin conductance, during height exposure. Studies show a potential dissociation between subjective fear and objective physiological measures, with posture and anxiety saturating at different elevations (20m vs 70m).",
                "metadatas": {
                    "source": "Coelho & Wallis (2010), Acrophobia: The Fear of Heights — ResearchGate / Journal of Anxiety Disorders",
                    "phobia": "Heights",
                    "url": "https://pubmed.ncbi.nlm.nih.gov/20466510/"
                }
            },
            # Closed Spaces (Claustrophobia)
            {
                "id": "res_claustro_1",
                "text": "Claustrophobia triggers the amygdala to signal fight-or-flight responses in confined spaces, primarily resulting in rapid heart rate and elevated blood pressure. MRI-based studies confirm significantly higher physiological distress in claustrophobic patients compared to controls.",
                "metadatas": {
                    "source": "Rauch et al. (1995), A PET investigation of simple phobias — NIH / Archives of General Psychiatry",
                    "phobia": "Closed Spaces",
                    "url": "https://pubmed.ncbi.nlm.nih.gov/7492253/"
                }
            },
            # Water (Aquaphobia)
            {
                "id": "res_aqua_1",
                "text": "Aquaphobia is classified as a specific phobia where exposure to water (or its anticipation) induces intense tachycardia, hyperventilation, and hyperhidrosis. This is distinct from the physiological 'diving reflex' which typically slows heart rate.",
                "metadatas": {
                    "source": "Ost (1989), One-session treatment for specific phobias — NIH / Behaviour Research and Therapy",
                    "phobia": "Water",
                    "url": "https://pubmed.ncbi.nlm.nih.gov/2914000/"
                }
            },
            # Darkness (Nyctophobia)
            {
                "id": "res_nycto_1",
                "text": "Nyctophobia triggers a 'startle response' in the brain's circuitry in the absence of visual cues, leading to immediate cortisol and adrenaline release. Fear responses are significantly heightened during darkness due to the lack of environmental assessment capabilities.",
                "metadatas": {
                    "source": "Muris et al. (2001), The Koala Fear Questionnaire — NIH / Behaviour Research and Therapy",
                    "phobia": "Darkness",
                    "url": "https://pubmed.ncbi.nlm.nih.gov/11254998/"
                }
            },
            # Forest (Shinrin-yoku/Phobia)
            {
                "id": "res_forest_1",
                "text": "While forest environments (Shinrin-yoku) generally reduce heart rate and activate the parasympathetic nervous system, phobic responses to specific forest stimuli can be treated using heart-rate-synced exposure therapy to enhance inhibitory learning.",
                "metadatas": {
                    "source": "Li (2010), Effect of forest bathing trips on human immune function — NIH / Environmental Health and Preventive Medicine",
                    "phobia": "Forest",
                    "url": "https://pubmed.ncbi.nlm.nih.gov/20354662/"
                }
            }
        ]

        # Add or update documents
        for item in research_data:
            self.collection.upsert(
                ids=[item["id"]],
                documents=[item["text"]],
                metadatas=[item["metadatas"]]
            )

    def generate_explanation(self, payload_json: str) -> tuple[str, str, str]:
        """
        Query DB for real research context and generate a structured DOCTOR-CENTRIC
        clinical report. Returns (explanation, citation_url).
        """
        try:
            payload = json.loads(payload_json)
        except json.JSONDecodeError:
            return "Error parsing payload.", "", ""

        trigger_code = payload.get("trigger_name", "Unknown")
        trigger_map = {
            "TRIGGER_HEIGHTS": "Heights / Acrophobia",
            "TRIGGER_CLOSED_SPACES": "Closed Spaces / Claustrophobia",
            "TRIGGER_WATER": "Water / Aquaphobia",
            "TRIGGER_DARKNESS": "Darkness / Nyctophobia",
            "TRIGGER_FOREST": "Forest Environments",
        }
        trigger = trigger_map.get(trigger_code, trigger_code)
        peak_hr = payload.get("peak_HR", 0)
        score = payload.get("anomaly_score", 0)

        # Classify severity
        if score <= -0.4:
            severity = "High"
        elif score <= -0.2:
            severity = "Moderate"
        else:
            severity = "Low"

        query_text = f"Physiological heart rate response to {trigger} phobia exposure."

        # Query ChromaDB for real research context
        results = self.collection.query(query_texts=[query_text], n_results=1)

        context = (
            results["documents"][0][0]
            if results and results["documents"] and results["documents"][0]
            else "Baseline physiological stress response."
        )
        meta = (
            results["metadatas"][0][0]
            if results and results["metadatas"] and results["metadatas"][0]
            else {}
        )
        source = meta.get("source", "Medical Database")
        citation_url = meta.get("url", "https://pubmed.ncbi.nlm.nih.gov/")

        # Structured prompt — enforces consistent section format
        prompt = (
            f"You are a Clinical Data Analyst for a VR-based Biofeedback Phobia Diagnostic System.\n"
            f"TARGET AUDIENCE: Attending Medical Doctor / Psychiatrist. Do NOT address the patient.\n\n"
            f"OBSERVATION DATA:\n"
            f"- Exposure Trigger: {trigger}\n"
            f"- Peak Heart Rate: {peak_hr} BPM\n"
            f"- Anomaly Severity Score: {score} ({severity})\n\n"
            f"RESEARCH CONTEXT (Source: {source}):\n"
            f"{context}\n\n"
            f"INSTRUCTIONS: Generate a formal clinical report using EXACTLY this structure and labels. "
            f"Do not add extra sections. Do not use markdown. Use plain text only.\n\n"
            f"TRIGGER: [phobia category]\n"
            f"PEAK HR: [BPM value]\n"
            f"SEVERITY: [Low / Moderate / High]\n\n"
            f"PHYSIOLOGICAL ASSESSMENT:\n"
            f"[2-3 sentences. Describe the observed physiological response using clinical terminology.]\n\n"
            f"RESEARCH ALIGNMENT:\n"
            f"[1-2 sentences. Relate the observed data to the provided research context.]\n\n"
            f"DIAGNOSTIC OBSERVATION:\n"
            f"[1 concise sentence. State the clinical conclusion for the attending physician.]"
        )

        if not self.groq_client:
            fallback = (
                f"TRIGGER: {trigger}\n"
                f"PEAK HR: {peak_hr} BPM\n"
                f"SEVERITY: {severity}\n\n"
                f"PHYSIOLOGICAL ASSESSMENT:\n"
                f"Patient exhibited acute tachycardia ({peak_hr} BPM) during {trigger} exposure, "
                f"consistent with a measurable phobic stress response.\n\n"
                f"RESEARCH ALIGNMENT:\n"
                f"Findings align with documented physiological responses. See: {source}.\n\n"
                f"DIAGNOSTIC OBSERVATION:\n"
                f"[SYSTEM NOTE: Detailed AI report unavailable — GROQ_API_KEY missing.]"
            )
            return fallback, citation_url, source

        try:
            response = self.groq_client.chat.completions.create(
                model='llama-3.1-8b-instant',
                messages=[{"role": "user", "content": prompt}]
            )
            explanation = response.choices[0].message.content
            return explanation, citation_url, source
        except Exception as e:
            return f"Error calling Groq API: {e}", citation_url, source
