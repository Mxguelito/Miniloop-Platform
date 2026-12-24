from pydantic import BaseModel, field_validator, Field


class ZonaCreate(BaseModel):
    nombre: str = Field(min_length=1, max_length=100)

    @field_validator("nombre", mode="before")
    @classmethod
    def normalizar_nombre(cls, valor):
        if isinstance(valor, str):
            return " ".join(valor.split())
        return valor


class ZonaResponse(BaseModel):
    id: int
    nombre: str
    estado: str

    model_config = {
        "from_attributes": True
    }