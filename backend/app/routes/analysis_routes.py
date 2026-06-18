from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile, status

from app.schemas.analysis import AnalysisListResponse, AnalysisUploadResponse
from app.services.analysis_service import analysis_service, build_upload_path


router = APIRouter(prefix="/analysis", tags=["analysis"])


@router.post("/upload", response_model=AnalysisUploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_video(
    background_tasks: BackgroundTasks,
    athlete_id: str = Form(...),
    file: UploadFile = File(...),
) -> AnalysisUploadResponse:
    if file.content_type not in {"video/mp4", "video/quicktime", "video/x-m4v"}:
        raise HTTPException(status_code=400, detail="Formato invalido. Envie um video MP4/MOV.")

    upload_path = build_upload_path(file.filename)
    content = await file.read()
    with open(upload_path, "wb") as out:
        out.write(content)

    analysis = analysis_service.create_processing_record(
        athlete_id=athlete_id,
        file_name=file.filename,
    )

    background_tasks.add_task(analysis_service.process_video, analysis.id, upload_path)

    return AnalysisUploadResponse(
        analysis_id=analysis.id,
        status="processing",
        message="Upload recebido. Processamento em andamento.",
    )


@router.get("", response_model=AnalysisListResponse)
def list_analyses() -> AnalysisListResponse:
    items = analysis_service.list_analyses()
    return AnalysisListResponse(items=items, total=len(items))


@router.get("/{analysis_id}")
def get_analysis(analysis_id: str):
    try:
        return analysis_service.get_analysis(analysis_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/cleanup/errors")
def cleanup_error_analyses():
    deleted = analysis_service.delete_error_analyses()
    return {"deleted": deleted}
