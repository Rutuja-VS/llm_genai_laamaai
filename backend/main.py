import os
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from backend.config import BASE_DIR, EMBEDDING_MODEL_NAME, SUPPORTED_ALGORITHMS, TOPIC_MAP
from backend.services.dataset_service import DatasetService
from backend.services.clustering_service import ClusteringService
from backend.services.topic_service import TopicService
from backend.services.summarization_service import SummarizationService
from backend.services.evaluation_service import EvaluationService
from backend.services.pipeline_service import PipelineService

app = FastAPI(
    title="Intelligent News Clustering & Summarization API",
    description="Backend API for Query-Driven Retrieval, Topic Discovery, and Comparative Analysis",
    version="1.0.0"
)

# CORS middleware for Vercel React frontend and local connections
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "*")
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryRequest(BaseModel):
    query: str = Field(..., example="climate change and renewable energy")
    algorithm: str = Field("kmeans", example="kmeans")
    top_k: int = Field(5, ge=1, le=20)
    model: str = Field("Auto", example="Auto")

class MultiPipelineRequest(BaseModel):
    query: str = Field(..., example="Artificial Intelligence in healthcare")
    model: str = Field("Auto", example="Auto")
    top_k: int = Field(5, ge=1, le=20)

class ComparisonRequest(BaseModel):
    query: str = Field(..., example="US elections")
    top_k: int = Field(5, ge=1, le=20)
    model: str = Field("Auto", example="Auto")

@app.on_event("startup")
async def startup_event():
    print("Starting FastAPI Application & Initializing ML Services...")
    ds = DatasetService.get_instance()
    ds.initialize()
    cs = ClusteringService.get_instance()
    cs.initialize()
    print("ML Pipeline Ready!")

@app.get("/api/health")
def health_check():
    ds = DatasetService.get_instance()
    cs = ClusteringService.get_instance()
    return {
        "status": "online",
        "pipeline_ready": ds.is_loaded and cs.is_initialized,
        "dataset_articles": len(ds.articles) if ds.is_loaded else 0,
        "embedding_model": EMBEDDING_MODEL_NAME
    }

@app.post("/api/generate")
@app.post("/api/generate_all")
def generate_all_summaries(req: MultiPipelineRequest):
    if not req.query or not req.query.strip():
        raise HTTPException(status_code=400, detail="Query string cannot be empty.")
    try:
        pipeline = PipelineService.get_instance()
        result = pipeline.process_all_pipelines(
            query=req.query.strip(),
            selected_model=req.model.strip() if req.model else "Auto",
            top_k=req.top_k,
        )
        return result
    except Exception as e:
        print(f"Error processing multi-pipeline query: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/query")
def process_user_query(req: QueryRequest):
    if not req.query or not req.query.strip():
        raise HTTPException(status_code=400, detail="Query string cannot be empty.")
    try:
        pipeline = PipelineService.get_instance()
        result = pipeline.process_query(
            query=req.query.strip(),
            algorithm=req.algorithm,
            top_k=req.top_k,
            model=req.model.strip() if req.model else "Auto",
        )
        return result
    except Exception as e:
        print(f"Error processing query: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/clusters/{algorithm}")
def get_cluster_data(algorithm: str):
    alg = algorithm.lower()
    if alg not in ["kmeans", "dbscan", "hybrid", "agglomerative"]:
        raise HTTPException(
            status_code=400,
            detail="Algorithm must be 'kmeans', 'dbscan', 'hybrid', or 'agglomerative'.",
        )
    cs = ClusteringService.get_instance()
    if not cs.is_initialized:
        cs.initialize()
    return cs.get_cluster_stats(alg)

@app.get("/api/articles/{article_id}")
def get_article_detail(article_id: int):
    ds = DatasetService.get_instance()
    if not ds.is_loaded:
        ds.initialize()
    article = ds.get_article(article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article index not found.")
    return article

@app.get("/api/topics")
def get_predefined_topics():
    return {
        "topic_categories": list(TOPIC_MAP.keys()),
        "topic_map": {k: list(v) for k, v in TOPIC_MAP.items()}
    }

@app.get("/api/comparison")
@app.post("/api/comparison/run")
def get_algorithm_comparison(req: Optional[ComparisonRequest] = None, query: Optional[str] = None):
    search_query = "climate change and renewable energy"
    top_k = 5
    model = "Auto"
    if req and req.query:
        search_query = req.query.strip()
        top_k = req.top_k
        model = req.model
    elif query:
        search_query = query.strip()

    pipeline = PipelineService.get_instance()
    return pipeline.compare_algorithms(search_query, top_k=top_k, model=model)

from fastapi.staticfiles import StaticFiles
from backend.services.assets_service import AssetsService

# Mount static files for visual_results, LDA, and summary_based_lda assets
static_dir = BASE_DIR / "backend" / "static"
if static_dir.exists():
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")

@app.get("/api/comparison/full")
def get_full_comparison_benchmark():
    assets_svc = AssetsService.get_instance()
    return assets_svc.get_full_comparison_benchmark()

@app.get("/api/lda/normal")
def get_lda_normal_data():
    assets_svc = AssetsService.get_instance()
    return assets_svc.get_lda_normal_data()

@app.get("/api/lda/summary_based")
def get_summary_based_lda_data():
    assets_svc = AssetsService.get_instance()
    return assets_svc.get_summary_based_lda_data()

@app.get("/api/prompts/25")
def get_25_evaluation_prompts():
    assets_svc = AssetsService.get_instance()
    return assets_svc.get_25_prompts_data()

@app.get("/api/algorithms/catalog")
def get_algorithms_catalog():
    assets_svc = AssetsService.get_instance()
    return assets_svc.get_algorithms_catalog()

@app.get("/api/config")
def get_app_config():
    ds = DatasetService.get_instance()
    if not ds.is_loaded:
        ds.initialize()
    return {
        "embedding_model": EMBEDDING_MODEL_NAME,
        "supported_algorithms": list(SUPPORTED_ALGORITHMS.keys()),
        "topic_categories": list(TOPIC_MAP.keys()),
        "max_articles_loaded": len(ds.articles)
    }

# Serve index.html static file at root
from fastapi.responses import FileResponse
@app.get("/")
def serve_index():
    index_file = BASE_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {"message": "AI News Summarization API operational. index.html not found."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)

