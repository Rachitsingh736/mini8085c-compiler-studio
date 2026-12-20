from __future__ import annotations

from pydantic import BaseModel, Field


class SourcePayload(BaseModel):
    source: str = Field(..., min_length=0)
    filename: str | None = None


class AssemblyPayload(BaseModel):
    assembly: str


class ExecutePayload(BaseModel):
    source: str
    max_instructions: int = 1_000_000
