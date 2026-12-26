import base64
import unittest

from core.admin_mfa import cargar_secretos, codigo_totp, estado_intentos, marca_sesion, paso_valido

# Public RFC 6238 test vector, never used as a deployment secret.
SEED = b"12345678901234567890"


class TestAdminMfaCore(unittest.TestCase):
    def test_rfc_vector_six_digits(self):
        self.assertEqual(codigo_totp(SEED, 59 // 30), "287082")
        self.assertEqual(codigo_totp(SEED, 1111111109 // 30), "081804")

    def test_current_and_previous_only(self):
        self.assertEqual(paso_valido(SEED, codigo_totp(SEED, 5), 150, None), 5)
        self.assertEqual(paso_valido(SEED, codigo_totp(SEED, 4), 150, None), 4)
        self.assertIsNone(paso_valido(SEED, codigo_totp(SEED, 6), 150, None))
        self.assertIsNone(paso_valido(SEED, codigo_totp(SEED, 3), 150, None))

    def test_no_replay(self):
        self.assertIsNone(paso_valido(SEED, codigo_totp(SEED, 5), 150, 5))
        self.assertIsNone(paso_valido(SEED, codigo_totp(SEED, 4), 150, 5))

    def test_reject_malformed(self):
        for code in ("", "12345", "1234567", "１２３４５６", " 123456"):
            self.assertIsNone(paso_valido(SEED, code, 150, None))

    def test_configuration_validates_unique_per_admin_seed(self):
        encoded = base64.b32encode(SEED).decode()
        self.assertEqual(cargar_secretos('{"1":"' + encoded + '"}'), {1: SEED})
        with self.assertRaisesRegex(ValueError, "SUPER_ADMIN_MFA_SECRETS"):
            cargar_secretos('{"1":"' + encoded + '","2":"' + encoded + '"}')
        for bad in ('[]', '{"0":"bad"}', '{"01":"bad"}', '{"1":"bad"}', '{"1":null}', '{"1":"a","1":"b"}'):
            with self.assertRaisesRegex(ValueError, "SUPER_ADMIN_MFA_SECRETS"):
                cargar_secretos(bad)

    def test_session_bound_to_seed_and_user(self):
        mark = marca_sesion(SEED, 1, "test-key")
        self.assertNotEqual(mark, marca_sesion(SEED, 2, "test-key"))
        self.assertNotEqual(mark, marca_sesion(b"x" * 20, 1, "test-key"))

    def test_attempt_window_and_clock_rollback(self):
        self.assertEqual(estado_intentos(600, None, None), (2, 0))
        self.assertEqual(estado_intentos(899, 2, 5), (2, 5))
        self.assertEqual(estado_intentos(900, 2, 5), (3, 0))
        self.assertEqual(estado_intentos(599, 2, 5), (2, 5))


class TestAdminMfaToken(unittest.TestCase):
    def test_claim_required_and_seed_rotation(self):
        from core.security import crear_access_token, token_admin_verificado
        self.assertFalse(token_admin_verificado(crear_access_token(1), 1, SEED))
        token = crear_access_token(1, admin_mfa_seed=SEED)
        self.assertTrue(token_admin_verificado(token, 1, SEED))
        self.assertFalse(token_admin_verificado(token, 2, SEED))
        self.assertFalse(token_admin_verificado(token, 1, b"x" * 20))
        self.assertFalse(token_admin_verificado("invalid", 1, SEED))
