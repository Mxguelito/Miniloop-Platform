from utils.branding_pdf import brand_image
from decimal import Decimal
from html import escape
from io import BytesIO
from fastapi import HTTPException
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from models.liquidacion import Liquidacion
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService
from services.informe_economico_service import InformeEconomicoService


class LiquidacionPdfService:
    def __init__(self, db):
        self.db = db

    def generar(self, consorcio_id, liquidacion_id, usuario):
        repo = ConsorcioRepository(self.db)
        if not repo.es_miembro(consorcio_id, usuario.id):
            raise HTTPException(403, "No tenés acceso a esta liquidación")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        liquidacion = self.db.get(Liquidacion, liquidacion_id)
        if liquidacion is None or liquidacion.consorcio_id != consorcio_id:
            raise HTTPException(404, "Liquidación no encontrada")
        d = liquidacion.cierre_historico
        if d is None:
            raise HTTPException(409, "El período todavía no está cerrado")
        admin = repo.es_administrador(consorcio_id, usuario.id)
        unidad = None if admin else repo.obtener_unidad_usuario(consorcio_id, usuario.id)
        return self.render(d, liquidacion_id, admin, unidad)

    @staticmethod
    def render(d, liquidacion_id, admin, unidad):
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=42, rightMargin=42,
                                topMargin=42, bottomMargin=52,
                                title="Liquidación integral - AURALOVI", author="AURALOVI")
        styles = getSampleStyleSheet()
        styles.add(ParagraphStyle(name="Section", fontName="Helvetica-Bold", fontSize=14,
            leading=18, textColor=colors.HexColor("#6542A6"), spaceBefore=18, spaceAfter=9))
        styles.add(ParagraphStyle(name="Brand", fontName="Helvetica-Bold", fontSize=30,
            leading=35, textColor=colors.HexColor("#21183F"), spaceAfter=12))
        body = []
        def para(value):
            return Paragraph(escape(str(value)), styles["Normal"])
        def section(title):
            body.append(Paragraph(title, styles["Section"]))
        def money(value):
            return InformeEconomicoService._moneda(Decimal(value))
        def table(headers, rows, widths):
            body.append(InformeEconomicoService._tabla([headers] + rows, widths))
        body.append(brand_image())
        body.append(Paragraph("Liquidación integral del consorcio", styles["Title"]))
        for line in [d["consorcio"], d["direccion"], f"Período: {d['mes']:02d}/{d['anio']}",
                     f"Liquidación N.º {liquidacion_id} | Cierre: {d['cerrado_en'][:10]}",
                     "Registro histórico cerrado | ARS"]:
            body.append(para(line))
        section("01. Balance económico registrado")
        table(["Concepto", "Importe"], [[label, money(d[key])] for label, key in [
            ("Saldo inicial", "saldo_inicial"), ("Ingresos", "total_ingresos"),
            ("Egresos", "total_gastos"), ("Saldo final", "saldo_final")]], [300, 210])
        for n, key, title in [(2, "ingresos", "Ingresos del período"), (3, "gastos", "Egresos del período")]:
            section(f"0{n}. {title}")
            rows = []
            for x in d[key]:
                concepto = x["concepto"]
                if key == "ingresos" and not admin:
                    concepto = "Cobro de expensas" if x.get("tipo") == "EXPENSA" else "Otro ingreso registrado"
                rows.append([x["fecha"], para(concepto), money(x["monto"])])
            table(["Fecha", "Concepto", "Importe"], rows or [["—", "Sin movimientos", "—"]], [85, 275, 150])
        section("04. Expensas y recaudación")
        r = d.get("recaudacion", {})
        table(["Concepto", "Importe"], [[label, money(r.get(key, "0"))] for label, key in [
            ("Expensas emitidas", "emitido"), ("Pagadas al cierre", "pagado_al_cierre"),
            ("Pendientes del período", "pendiente"), ("Deuda anterior pendiente", "deuda_anterior_pendiente"),
            ("Cobros del período", "cobros_periodo"), ("Recuperación de deuda", "recuperacion_deuda"),
            ("Ingresos registrados por expensas", "ingresos_expensas"),
            ("Diferencia de conciliación", "diferencia_conciliacion")]], [300, 210])
        body.append(para("Los cobros de expensas ya forman parte de los ingresos. No se suman nuevamente al saldo."))
        section("05. Detalle de expensas por unidad" if admin else "05. Historial de tu unidad")
        rows = [[para(x["unidad"]), f"{x['mes']:02d}/{x['anio']}", money(x["monto"]),
                 x["estado"], x["fecha_pago"] or "—"] for x in d["expensas"]
                if admin or (unidad is not None and x["unidad_id"] == unidad)]
        table(["Unidad", "Período", "Importe", "Estado", "Pago"], rows or [["—", "—", "—", "—", "—"]],
              [105, 75, 125, 105, 100])
        if d.get("version", 1) >= 2:
            section("06. Cobranzas y recargos")
            table(["Concepto", "Importe"], [
                ["Recargos pendientes al cierre", money(d.get("recargos_pendientes", "0"))],
                ["Cobros de recargos del período", money(d.get("cobros_recargos", "0"))],
            ], [300, 210])
            rows = [[para(x["tipo"]), x["fecha"], money(x["monto"]), money(x["pagado"]), money(x["saldo"])]
                    for x in d.get("recargos", []) if admin or (unidad is not None and x["unidad_id"] == unidad)]
            table(["Tipo", "Fecha", "Cargo", "Pagado", "Saldo"], rows or [["—", "—", "—", "—", "—"]], [100, 100, 105, 105, 100])
            rows = [[para(x["unidad"]), f"{x['mes']:02d}/{x['anio']}", money(x.get("pagado_al_cierre", "0")), money(x.get("saldo_pendiente", "0"))]
                    for x in d["expensas"] if admin or (unidad is not None and x["unidad_id"] == unidad)]
            table(["Unidad", "Período", "Capital pagado", "Pendiente"], rows or [["—", "—", "—", "—"]], [130, 100, 140, 140])
        section("Observaciones administrativas")
        body.append(para(d.get("observaciones") or "Sin observaciones."))
        body.append(Spacer(1, 14))
        body.append(para("Importes según registros disponibles al cierre. No constituye una conciliación bancaria certificada."))
        def footer(canvas, doc):
            canvas.saveState()
            canvas.setStrokeColor(colors.HexColor("#DDD5EB"))
            canvas.line(42, 42, A4[0]-42, 42)
            canvas.setFont("Helvetica", 8)
            canvas.drawString(42, 28, "AURALOVI | Rendición de cuentas | Registro histórico")
            canvas.drawRightString(A4[0]-42, 28, f"Página {doc.page}")
            canvas.restoreState()
        doc.build(body, onFirstPage=footer, onLaterPages=footer)
        return buffer.getvalue()
