# 🐷 Cozy Cuentas · alfa 0.4

App web personal (mobile-first) para organizar el día a día: dinero, dieta y compra. Diseño cozy con colores suaves, con **modo claro, oscuro o automático**.

## Instalar en el móvil
Abre la web de la app en el móvil y:
- **Android (Chrome)**: menú ⋮ → *Instalar app* o *Añadir a pantalla de inicio*.
- **iPhone (Safari)**: botón Compartir → *Añadir a pantalla de inicio*.

Se abre a pantalla completa como una app y funciona sin conexión.

## Qué hace
**Dinero**
- Ingresos y gastos con categoría, descripción y fecha. **Categorías propias** (gimnasio, hijos, coche…), creadas en Ajustes o al apuntar.
- **Cuentas** opcionales (banco, efectivo, tarjeta…) con su saldo.
- **Buscador y filtros** en Movimientos: texto, tipo, categoría, cuenta y periodo (mes, 3 meses, año, todo), con el total de lo filtrado.
- **Presupuesto total y por categoría**, con aviso al llegar al 80 % y al pasarte.
- **Metas de ahorro**: objetivo, fecha, aportaciones y cuánto apartar al mes (comparado con tu ahorro real).
- **Calculadora en la cantidad**: escribe `24,50/2`, `12+8,30`, `(10+5)*2`…
- **Gastos compartidos**: "Pagué yo" o "Pagó otra persona", entre N personas. Se apunta solo tu parte y la app lleva quién te debe y a quién debes (tarjeta *Cuentas pendientes*, botón *Saldado*).
- **Periódicos** (nómina, alquiler, suscripciones…): cada semana, mes, año o cada X días/semanas/meses/años, con fecha de fin opcional. Se apuntan solos cuando llega el día. Se pueden pausar.
- Previsión del balance a fin de mes contando los periódicos pendientes.
- **Balance por mes y por año**: positivo/negativo, gráfico, acumulado, mejor y peor mes, % de ahorro y comparativa entre años.
- Estadísticas por categoría.
- **Copia de seguridad**: aviso cada X días y un botón que la envía a Drive, iCloud, correo… (o la descarga). Restaurar en otro móvil.

**Mi perfil**
- Género, edad, altura, peso, actividad y objetivo → calorías y proteína orientativas.
- Día de la compra, preferencias (vegetariana, sin gluten…) y alergias (avisa si un plato las contiene).

**Dieta**
- Plantillas de unas 2.000 kcal/día (Mediterránea, Vegetariana, Económica), dieta vacía o **pegar tu propia dieta** en texto.
- Editor de platos e ingredientes por ración, copiar un plato a otros días, raciones (personas).
- En Inicio: "Hoy comes" con la próxima comida.
- **Ingesta estimada**: kcal y proteína de cada plato y del día, comparadas con tu objetivo.

**Ahorro**
- Ahorro del mes y del año en Inicio (cantidad y % de tus ingresos), y ahorro anual + ahorro medio mensual en Balance.

**Compra**
- Lista de la compra automática desde la dieta, ordenada por pasillos. Eliges si compras **1 vez por semana, 2 veces por semana** (lunes–jueves / viernes–domingo) **o cada 2 semanas**, y la lista cubre lo que comes en ese periodo.
- **Consumo de cada producto**: "½ cebolla en 6 comidas → 3 ud", "en 8 comidas → 1,4 kg".
- **Cómo lo compras** (📦): malla de 3 kg, paquete de 1 kg, pack de 3 latas, unidad… La lista redondea a envases enteros y puedes subir o bajar con − / +.
- **Despensa**: indica lo que tienes en casa. Al pulsar *✅ Compra hecha* lo que sobra se guarda y se descuenta en la siguiente (si compras 2 kg de pasta y comes 1,4 kg, la próxima vez solo te pide 1 paquete).
- Se pueden añadir productos sueltos.
- **Mis productos**: tus productos con su precio en cada supermercado y su formato (1 kg, 500 g, 6 ud…). Compara el precio por kilo/litro aunque cada súper lo venda distinto.
- **Tickets**: escríbelos o pega el ticket digital de tu súper. Actualizan los precios y pueden apuntar el gasto solo.
- **Optimización**: coste estimado de la lista, mejor tienda y si compensa combinar dos tiendas.

**Privacidad**: los datos se guardan **solo en tu dispositivo** (localStorage). El repositorio contiene solo el código. Haz copias desde *Ajustes → Copia de seguridad*.

## Archivos
- `index.html` – estructura
- `styles.css` – estilos, paleta clara y oscura
- `data.js` – categorías, plantillas de dieta, pasillos, unidades, nutrición
- `app.js` – perfil, movimientos, periódicos, compartidos, balance, tema
- `food.js` – dieta, lista de la compra, productos, tickets
- `manifest.json`, `sw.js`, `icons/` – instalación como app y uso sin conexión
