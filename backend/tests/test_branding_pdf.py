import io
import unittest
from reportlab.platypus import SimpleDocTemplate
from utils.branding_pdf import LOGO_PATH, brand_image


class BrandingPdfTest(unittest.TestCase):
    def test_logo_is_available_and_renders(self):
        self.assertTrue(LOGO_PATH.is_file())
        output = io.BytesIO()
        SimpleDocTemplate(output).build([brand_image()])
        self.assertTrue(output.getvalue().startswith(b"%PDF"))
