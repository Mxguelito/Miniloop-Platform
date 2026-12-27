from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    codigo_mfa: str | None = Field(default=None, max_length=16)


class UsuarioLoginResponse(BaseModel):
    id: int
    nombre: str
    email: str
    estado: str

    model_config = {
        "from_attributes": True
    }


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    usuario: UsuarioLoginResponse