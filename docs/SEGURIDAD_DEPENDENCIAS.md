# Estado de seguridad de dependencias

## 01/01/2027 — CVE-2026-137940 / Pillow

La auditoría de Python del PR de identidad AURALOVI detectó Pillow 13.0.0. El aviso oficial es [GHSA-rr9w-vmjp-9cg9](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9). Se refiere a operaciones aritméticas de ImageMath; la versión corregida indicada es 13.1.0, todavía sin publicación estable en [PyPI](https://pypi.org/project/pillow/) a la fecha de revisión. No debe instalarse una versión inexistente ni deshabilitarse la auditoría.

### Mitigación aplicada

- Los tres puntos de entrada de imágenes aportadas por usuarios (avatar, fotografía de producto y comprobante de expensa) limitan los decodificadores directamente en Image.open. JPEG, PNG y WebP según la función; TIFF no se intenta abrir.
- Conservan el límite de tamaño y dimensiones, validaciones existentes y procesamiento posterior. Los comprobantes PDF mantienen su tratamiento anterior.
- El código de aplicación revisado no utiliza ImageMath; el logo utilizado en PDF es un recurso PNG local.
- Las pruebas ejercitan los formatos autorizados y comprueban que el decodificador TIFF no llegue a ejecutarse.

### Límite de la mitigación

Esta defensa reduce la exposición de la aplicación, pero no elimina el hallazgo en la dependencia ni certifica la ausencia de otras rutas de exposición. Mantener la auditoría activa. Actualizar Pillow a una versión estable corregida cuando se publique, ejecutar nuevamente CI y auditoría, y verificar el despliegue. No considerar completada la puerta de seguridad mientras la auditoría falle.
