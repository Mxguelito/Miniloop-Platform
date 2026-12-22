from datetime import date
from decimal import Decimal
from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import (
    getSampleStyleSheet,
    ParagraphStyle
)
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from sqlalchemy.orm import Session
from html import escape

from models.usuario import Usuario
from models.consorcio import Consorcio

from repositories.gasto_repository import GastoRepository
from repositories.ingreso_repository import IngresoRepository
from services.resumen_economico_service import (
    ResumenEconomicoService
)


class InformeEconomicoService:

    MESES = (
        "Enero", "Febrero", "Marzo",
        "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre",
        "Octubre", "Noviembre", "Diciembre"
    )

    def __init__(self, db: Session):

        self.db = db

        self.resumen_service = (
            ResumenEconomicoService(db)
        )

        self.gasto_repository = GastoRepository(db)

        self.ingreso_repository = IngresoRepository(db)


    # =========================
    # FORMATO MONETARIO
    # =========================

    @staticmethod
    def _moneda(monto: Decimal) -> str:

        valor = f"{monto:,.2f}"

        valor = (
            valor.replace(",", "_")
            .replace(".", ",")
            .replace("_", ".")
        )

        return f"$ {valor}"


    # =========================
    # ESTILO DE TABLAS
    # =========================

    @staticmethod
    def _tabla(datos, anchos):

        tabla = Table(
            datos,
            colWidths=anchos,
            repeatRows=1
        )

        tabla.setStyle(
            TableStyle([
                (
                    "BACKGROUND",
                    (0, 0), (-1, 0),
                    colors.HexColor("#21183F")
                ),
                (
                    "TEXTCOLOR",
                    (0, 0), (-1, 0),
                    colors.white
                ),
                (
                    "FONTNAME",
                    (0, 0), (-1, 0),
                    "Helvetica-Bold"
                ),
                (
                    "FONTNAME",
                    (0, 1), (-1, -1),
                    "Helvetica"
                ),
                (
                    "ROWBACKGROUNDS",
                    (0, 1), (-1, -1),
                    [
                        colors.white,
                        colors.HexColor("#F5F2FA")
                    ]
                ),
                (
                    "ALIGN",
                    (1, 1), (-1, -1),
                    "RIGHT"
                ),
                (
                    "VALIGN",
                    (0, 0), (-1, -1),
                    "MIDDLE"
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0), (-1, -1),
                    10
                ),
                (
                    "TOPPADDING",
                    (0, 0), (-1, -1),
                    10
                ),
                (
                    "LINEBELOW",
                    (0, 0), (-1, -1),
                    0.4,
                    colors.HexColor("#DDE5E0")
                ),
            ])
        )

        return tabla


    # =========================
    # GENERAR INFORME
    # =========================

    def generar(
        self,
        consorcio_id: int,
        usuario: Usuario,
        mes: int,
        anio: int
    ) -> bytes:

        # Reutilizamos la validación de permisos
        # y los cálculos existentes.

        resumen = self.resumen_service.obtener(
            consorcio_id=consorcio_id,
            usuario=usuario,
            mes=mes,
            anio=anio
        )

        consorcio = self.db.get(
            Consorcio,
            consorcio_id
        )

        ingresos_periodo = (
            self.ingreso_repository
            .obtener_total_por_periodo(
                consorcio_id,
                mes,
                anio
            )
        )

        gastos_periodo = (
            self.gasto_repository
            .obtener_total_por_periodo(
                consorcio_id,
                mes,
                anio
            )
        )

        resultado_periodo = (
            ingresos_periodo - gastos_periodo
        )

        gastos = [
            gasto
            for gasto in
            self.gasto_repository.listar_por_consorcio(
                consorcio_id
            )
            if gasto.fecha.month == mes
            and gasto.fecha.year == anio
        ]

        recaudacion = resumen.recaudacion

        buffer = BytesIO()

        documento = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=40,
            leftMargin=40,
            topMargin=40,
            bottomMargin=54,
            title="Informe económico - MiniLoop",
            author="MiniLoop"
        )

        estilos = getSampleStyleSheet()

        estilos.add(
            ParagraphStyle(
                name="MiniLoopTitulo",
                fontName="Helvetica-Bold",
                fontSize=28,
                leading=34,
                textColor=colors.HexColor("#21183F"),
                alignment=TA_CENTER,
                spaceAfter=12
            )
        )

        estilos.add(
            ParagraphStyle(
                name="MiniLoopSeccion",
                fontName="Helvetica-Bold",
                fontSize=14,
                leading=18,
                textColor=colors.HexColor("#6542A6"),
                spaceBefore=16,
                spaceAfter=10
            )
        )

        contenido = []

        # =========================
        # ENCABEZADO
        # =========================

        contenido.append(
            Paragraph(
                "MiniLoop",
                estilos["MiniLoopTitulo"]
            )
        )

        contenido.append(
            Paragraph(
                "Informe económico del consorcio",
                estilos["Title"]
            )
        )

        nombre = (
            consorcio.nombre
            if consorcio
            else f"Consorcio {consorcio_id}"
        )

        contenido.append(
            Paragraph(
                f"<b>Consorcio:</b> {escape(nombre, quote=False)}",
                estilos["Normal"]
            )
        )

        contenido.append(Spacer(1, 6))

        contenido.append(
            Paragraph(
                f"<b>Período:</b> "
                f"{self.MESES[mes - 1]} {anio}",
                estilos["Normal"]
            )
        )

        contenido.append(Spacer(1, 6))

        contenido.append(
            Paragraph(
                f"<b>Fecha de emisión:</b> "
                f"{date.today():%d/%m/%Y}",
                estilos["Normal"]
            )
        )

        # =========================
        # RESUMEN ACUMULADO
        # =========================

        contenido.append(
            Paragraph(
                "1. Resumen económico acumulado",
                estilos["MiniLoopSeccion"]
            )
        )

        contenido.append(
            self._tabla(
                [
                    ["Concepto", "Importe"],
                    [
                        "Total de ingresos",
                        self._moneda(
                            resumen.total_ingresos
                        )
                    ],
                    [
                        "Total de gastos",
                        self._moneda(
                            resumen.total_gastos
                        )
                    ],
                    [
                        "Saldo acumulado",
                        self._moneda(resumen.saldo)
                    ],
                ],
                [300, 210]
            )
        )

        # =========================
        # MOVIMIENTOS DEL PERÍODO
        # =========================

        contenido.append(
            Paragraph(
                "2. Movimientos del período",
                estilos["MiniLoopSeccion"]
            )
        )

        contenido.append(
            self._tabla(
                [
                    ["Concepto", "Importe"],
                    [
                        "Ingresos del período",
                        self._moneda(ingresos_periodo)
                    ],
                    [
                        "Gastos del período",
                        self._moneda(gastos_periodo)
                    ],
                    [
                        "Resultado del período",
                        self._moneda(resultado_periodo)
                    ],
                ],
                [300, 210]
            )
        )

        # =========================
        # RECAUDACIÓN
        # =========================

        contenido.append(
            Paragraph(
                "3. Recaudación de expensas",
                estilos["MiniLoopSeccion"]
            )
        )

        contenido.append(
            self._tabla(
                [
                    ["Concepto", "Valor"],
                    [
                        "Total liquidado",
                        self._moneda(
                            recaudacion.total_liquidado
                        )
                    ],
                    [
                        "Total recaudado",
                        self._moneda(
                            recaudacion.total_recaudado
                        )
                    ],
                    [
                        "Total pendiente",
                        self._moneda(
                            recaudacion.total_pendiente
                        )
                    ],
                    [
                        "Porcentaje recaudado",
                        f"{recaudacion.porcentaje_recaudado}%"
                    ],
                    [
                        "Unidades liquidadas",
                        str(recaudacion.unidades_totales)
                    ],
                    [
                        "Unidades pagadas",
                        str(recaudacion.unidades_pagadas)
                    ],
                    [
                        "Unidades pendientes",
                        str(recaudacion.unidades_pendientes)
                    ],
                ],
                [300, 210]
            )
        )

        # =========================
        # DETALLE DE GASTOS
        # =========================

        contenido.append(
            Paragraph(
                "4. Detalle de gastos del período",
                estilos["MiniLoopSeccion"]
            )
        )

        if gastos:

            datos_gastos = [
                ["Concepto", "Fecha", "Importe"]
            ]

            for gasto in gastos:

                datos_gastos.append([
                    Paragraph(
                       escape(gasto.concepto, quote=False),
                        estilos["Normal"]
                    ),
                    gasto.fecha.strftime("%d/%m/%Y"),
                    self._moneda(gasto.monto)
                ])

            contenido.append(
                self._tabla(
                    datos_gastos,
                    [250, 100, 160]
                )
            )

        else:

            contenido.append(
                Paragraph(
                    "No se registraron gastos "
                    "en este período.",
                    estilos["Normal"]
                )
            )

        # =========================
        # PIE DEL INFORME
        # =========================

        contenido.append(Spacer(1, 24))

        contenido.append(
            Paragraph(
                "Documento generado por MiniLoop. "
                "Los importes corresponden a los "
                "movimientos registrados en el sistema.",
                estilos["Normal"]
            )
        )

        def pie(canvas, doc):
            canvas.saveState()
            ancho, _ = A4
            canvas.setStrokeColor(colors.HexColor("#DDD5EB"))
            canvas.line(40, 42, ancho - 40, 42)
            canvas.setFont("Helvetica", 8)
            canvas.setFillColor(colors.HexColor("#514568"))
            canvas.drawString(40, 28, "MINILOOP | Transparencia económica | ARS")
            canvas.drawRightString(ancho - 40, 28, f"Página {doc.page}")
            canvas.restoreState()

        documento.build(contenido, onFirstPage=pie, onLaterPages=pie)

        resultado = buffer.getvalue()

        buffer.close()

        return resultado