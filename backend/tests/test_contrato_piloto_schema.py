import unittest
from hashlib import sha256

from pydantic import ValidationError

from core.contrato_piloto import documento_actual, huella
from schemas.contrato_piloto import ConfirmacionContratoPiloto


class ContratoPilotoTest(unittest.TestCase):
    def test_document_fingerprint_and_notice(self):
        doc = documento_actual()
        self.assertEqual(doc["sha256"], sha256(doc["texto"].encode("utf-8")).hexdigest())
        self.assertNotEqual(huella(doc["texto"] + " "), doc["sha256"])
        self.assertIn("DOCUMENTO FICTICIO", doc["texto"])
        self.assertIn("no constituye", doc["texto"].lower())
        self.assertEqual(doc, documento_actual())

    def test_explicit_confirmation(self):
        doc = documento_actual()
        data = {"version": doc["version"], "sha256": doc["sha256"], "acepto_simulacion": True}
        self.assertTrue(ConfirmacionContratoPiloto(**data).acepto_simulacion)
        for cambio in ({"acepto_simulacion": False}, {"acepto_simulacion": "true"},
                       {"sha256": "fake"}, {"usuario_id": 42}, {"texto": "inventado"}):
            with self.subTest(cambio=cambio), self.assertRaises(ValidationError):
                ConfirmacionContratoPiloto(**{**data, **cambio})
