# 🐷 Cozy Cuentas · alfa 0.2

App web personal (mobile-first) para organizar el día a día: dinero, dieta y compra. Diseño cozy con colores suaves, con **modo claro, oscuro o automático**.

## Instalar en el móvil
Abre la web de la app en el móvil y:
- **Android (Chrome)**: menú ⋮ → *Instalar app* o *Añadir a pantalla de inicio*.
- **iPhone (Safari)**: botón Compartir → *Añadir a pantalla de inicio*.

Se abre a pantalla completa como una app y funciona sin conexión.

## Qué hace
**Dinero**
- Ingresos y gastos con categoría, descripción y fecha.
- **Calculadora en la cantidad**: escribe `24,50/2`, `12+8,30`, `(10+5)*2`…
- **Gastos compartidos**: "Pagué yo" o "Pagó otra persona", entre N personas. Se apunta solo tu parte y la app lleva quién te debe y a quién debes (tarjeta *Cuentas pendientes*, botón *Saldado*).
- **Periódicos** (nómina, alquiler, suscripciones…): cada semana, mes, año o cada X días/semanas/meses/años, con fecha de fin opcional. Se apuntan solos cuando llega el día. Se pueden pausar.
- Previsión del balance a fin de mes contando los periódicos pendientes.
- **Balance por mes y por año**: positivo/negativo, gráfico, acumulado, mejor y peor mes, % de ahorro y comparativa entre años.
- Presupuesto mensual, estadísticas por categoría, exportar/importar copia.

**Mi perfil**
- Género, edad, altura, peso, actividad y objetivo → IMC, agua, calorías y proteína orientativas.
- Horario (levantarse, acostarse, trabajo y días), hora de cada comida, día de la compra.
- Preferencias (vegetariana, sin gluten…) y alergias (avisa si un plato las contiene).

**Dieta**
- Plantillas (Mediterránea, Vegetariana, Económica), dieta vacía o **pegar tu propia dieta** en texto.
- Editor de platos e ingredientes por ración, copiar un plato a otros días, raciones (personas).
- En Inicio: "Hoy comes" con la próxima comida.
- **Ingesta estimada**: kcal y proteína de cada plato y del día, comparadas con tu objetivo.

**Ahorro**
- Ahorro del mes y del año en Inicio (cantidad y % de tus ingresos), y ahorro anual + ahorro medio mensual en Balance.

**Compra**
- Lista de la compra automática desde la dieta, **sin cantidades**, ordenada por pasillos, según cómo compres (1 vez/semana, 2 veces/semana o cada 2 semanas). Se pueden añadir productos sueltos.
- **Mis productos**: tus productos con su precio en cada supermercado y su formato (1 kg, 500 g, 6 ud…). Compara el precio por kilo/litro aunque cada súper lo venda distinto.
- **Tickets**: escríbelos, pégalos o escanéalos con foto (beta, necesita conexión). Actualizan los precios y pueden apuntar el gasto solo.
- **Optimización**: coste estimado de la lista, mejor tienda y si compensa combinar dos tiendas.

**Privacidad**: los datos se guardan **solo en tu dispositivo** (localStorage). El repositorio contiene solo el código. Haz copias desde *Ajustes → Copia de seguridad*.

## Archivos
- `index.html` – estructura
- `styles.css` – estilos, paleta clara y oscura
- `data.js` – categorías, plantillas de dieta, pasillos, unidades, nutrición
- `app.js` – perfil, movimientos, periódicos, compartidos, balance, tema
- `food.js` – dieta, lista de la compra, productos, tickets
- `manifest.json`, `sw.js`, `icons/` – instalación como app y uso sin conexión
