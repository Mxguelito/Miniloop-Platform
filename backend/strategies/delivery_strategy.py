
from decimal import Decimal

from strategies.estrategia_entrega import EstrategiaEntrega


COSTO_DELIVERY = Decimal("2000.00")


class DeliveryStrategy(EstrategiaEntrega):

    def calcular_total(self, total_productos: Decimal) -> Decimal:
        return total_productos + COSTO_DELIVERY
