
from decimal import Decimal

from strategies.estrategia_entrega import EstrategiaEntrega


class RetiroStrategy(EstrategiaEntrega):

    def calcular_total(self, total_productos: Decimal) -> Decimal:
        return total_productos
