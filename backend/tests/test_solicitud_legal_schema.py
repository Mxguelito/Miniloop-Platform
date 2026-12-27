import unittest
from pydantic import ValidationError
from schemas.solicitud_legal import (
    EstadoSolicitud, SolicitudLegalCambio, SolicitudLegalCreate, TRANSICIONES,
)


class SolicitudLegalSchemaTest(unittest.TestCase):
    def datos(self, **kwargs):
        return {"tipo": "ACCESO", "contacto": "demo@example.com",
                "detalle": "Solicitud ficticia de acceso.", **kwargs}

    def test_fictional_request(self):
        self.assertEqual(SolicitudLegalCreate(**self.datos()).contacto, "demo@example.com")

    def test_real_mail_is_rejected(self):
        with self.assertRaises(ValidationError):
            SolicitudLegalCreate(**self.datos(contacto="test@invalid.test"))

    def test_reject_unknown_fields_and_types(self):
        for extra in ({"estado": "CERRADA"}, {"tipo": "OTRO"}, {"detalle": "x"*501}, {"detalle": "   "}, {"detalle": "Texto\x00invalido"}):
            with self.subTest(extra=extra), self.assertRaises(ValidationError):
                SolicitudLegalCreate(**self.datos(**extra))

    def test_status_policy(self):
        self.assertEqual(TRANSICIONES[EstadoSolicitud.RECIBIDA], {EstadoSolicitud.EN_REVISION})
        self.assertEqual(TRANSICIONES[EstadoSolicitud.EN_REVISION], {EstadoSolicitud.CERRADA})
        self.assertFalse(TRANSICIONES[EstadoSolicitud.CERRADA])
        with self.assertRaises(ValidationError):
            SolicitudLegalCambio(estado_anterior="RECIBIDA", estado="OTRO")
