import json
from dataclasses import asdict
from src.core.orchestrator import SynthesizedAnswer
from pymongo import MongoClient
from PIL import Image
import io
from pathlib import Path
import pandas as pd
import matplotlib as plt

def save_results(result: SynthesizedAnswer, filename: str = "rag_results.json"):
    output = asdict(result)
    output['evidence_summary'] = [asdict(e) for e in result.evidence_summary]
    del output['agent_contributions']

    with open(filename, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)
    print(f"💾 Results saved to {filename}")

def render_output(result: SynthesizedAnswer, elapsed_time: float) -> None:
    MONGO_URI = ''
    client = MongoClient(MONGO_URI)
    db = client['nasa_papers']
    papers = db['papers']

    print("\n" + "="*80 + "\n📊 SYNTHESIZED ANSWER\n" + "="*80)
    print(f"\n{result.answer}\n")

    if result.key_findings:
        print("="*80 + "\n🔑 KEY FINDINGS\n" + "="*80)
        for i, finding in enumerate(result.key_findings, 1):
            print(f"\n{i}. {finding}")

    top_table = next((t for t in result.relevant_tables if t.get('relevance_score', 0) > 0), None)
    top_figure = next((f for f in result.relevant_figures if f.get('relevance_score', 0) > 0), None)

    if top_table:
        print("\n" + "="*80 + "\n📊 MOST RELEVANT TABLE\n" + "="*80)
        try:
            paper_doc = papers.find_one({'_id': top_table['source']})
            table_doc = None

            if paper_doc and 'tables' in paper_doc:
                for tbl in paper_doc['tables']:
                    if tbl.get('table_name').split(".")[0] == top_table['filename'].split(".")[0]:
                        table_doc = tbl
                        break
            
            if table_doc and table_doc.get('table_json'):
                print(f"\nDisplaying data from: {top_table['source']} and {top_table['filename']} (Relevance Score: {top_table['relevance_score']})")
                df = pd.DataFrame(table_doc['table_json'])
                print(df.head(10))

            else:
                print(f"\nCould not find table file at: {top_table['filename']}")
        except Exception as e:
            print(f"\nError displaying table: {e}")

    if top_figure:
        print("\n" + "="*80 + "\n🖼️ MOST RELEVANT FIGURE\n" + "="*80)
        try:
            paper_doc = papers.find_one({'_id': top_figure['source']})
            figure_doc = None
            if paper_doc and 'images' in paper_doc:
                for fig in paper_doc['images']:
                    # print(fig.get('fig_name'))
                    # print(f"{'_'.join(top_figure['item_id'].split('_')[1:])}.jpg")
                    if fig.get('fig_name') == f"{'_'.join(top_figure['item_id'].split('_')[1:])}.jpg" and fig.get('image'):
                        figure_doc = fig
                        break

            if figure_doc and figure_doc.get('image'):
                print(f"\nDisplaying image from MongoDB: {figure_doc.get('filename', top_figure['item_id'])} (Relevance Score: {top_figure['relevance_score']})")
                print(f"Caption: {top_figure.get('details', 'N/A')}")
                img = Image.open(io.BytesIO(figure_doc['image']))
                plt.figure(figsize=(8, 6))
                plt.imshow(img)
                plt.axis('off')
                plt.show()

            else:
                print(f"\nCould not find image file for figure ID {top_figure['item_id']}")
        except Exception as e:
            print(f"\nError displaying image: {e}")

    if result.knowledge_gaps:
        print("\n" + "="*80 + "\n🔬 KNOWLEDGE GAPS\n" + "="*80)
        for gap in result.knowledge_gaps:
            print(f"\n• {gap}")

    print("\n" + "="*80 + "\n📈 SYSTEM METRICS\n" + "="*80)
    print(f"\n• Confidence Score: {result.confidence_score:.2%}")
    print(f"• Citations Found: {len(result.citations)}")
    print(f"• Processing Time: {elapsed_time:.2f}s")

    if result.citations:
        print("\n" + "="*80 + "\n📚 SOURCES\n" + "="*80)
        for i, citation in enumerate(result.citations, 1):
            print(f"{i}. {citation}")
    print("\n" + "="*80 + "\n✅ ANALYSIS COMPLETE\n" + "="*80 + "\n")



