"""
NutriLens Backend - Scan Schemas

Pydantic models for scan operations.
"""

from datetime import datetime
from typing import Optional, Any

from pydantic import BaseModel, Field

from app.db.models.scan import OverallVerdict


class OCRResult(BaseModel):
    """OCR result for a single image."""
    confidence: float = Field(0.0, description="OCR confidence score 0-1")
    word_count: int = Field(0, description="Number of words detected")
    raw_text: Optional[str] = Field(None, description="Raw OCR text")
    quality: str = Field("unknown", description="Quality indicator: good/medium/low")


class OCRResults(BaseModel):
    """OCR results for both images."""
    ingredients: Optional[OCRResult] = None
    nutrition: Optional[OCRResult] = None
    # Legacy single-image result
    combined: Optional[OCRResult] = None


class ScanCreate(BaseModel):
    """Schema for creating a scan."""
    category_id: int
    product_name: Optional[str] = Field(None, max_length=255)
    brand: Optional[str] = Field(None, max_length=255)
    claim_text: Optional[str] = Field(None, max_length=1000)
    # Legacy
    label_image_file_id: Optional[int] = None
    # New two-image support
    ingredients_image_file_id: Optional[int] = None
    nutrition_image_file_id: Optional[int] = None


class ScanResponse(BaseModel):
    """Schema for scan response."""
    id: int
    user_id: int
    category_id: int
    product_name: Optional[str] = None
    brand: Optional[str] = None
    claim_text: Optional[str] = None
    # Legacy image
    label_image_file_id: Optional[int] = None
    label_image_url: Optional[str] = None
    # New two-image support
    ingredients_image_file_id: Optional[int] = None
    nutrition_image_file_id: Optional[int] = None
    ingredients_image_url: Optional[str] = None
    nutrition_image_url: Optional[str] = None
    # OCR data
    ocr_raw_text: Optional[str] = None
    ocr_raw_ingredients_text: Optional[str] = None
    ocr_raw_nutrition_text: Optional[str] = None
    ocr_results: Optional[OCRResults] = None
    # Parsed data
    parsed_ingredients: Optional[dict] = None
    parsed_nutrition: Optional[dict] = None
    # Analysis
    results: Optional[dict] = None
    overall_verdict: OverallVerdict
    created_at: datetime
    
    class Config:
        from_attributes = True


class ScanSummary(BaseModel):
    """Schema for scan list summary."""
    id: int
    product_name: Optional[str] = None
    brand: Optional[str] = None
    category_id: int
    overall_verdict: OverallVerdict
    created_at: datetime
    # Include image URLs for thumbnails
    label_image_url: Optional[str] = None
    ingredients_image_url: Optional[str] = None
    nutrition_image_url: Optional[str] = None
    
    class Config:
        from_attributes = True


class ScanUpdate(BaseModel):
    """Schema for updating a scan."""
    product_name: Optional[str] = Field(None, max_length=255)
    brand: Optional[str] = Field(None, max_length=255)
    claim_text: Optional[str] = Field(None, max_length=1000)
