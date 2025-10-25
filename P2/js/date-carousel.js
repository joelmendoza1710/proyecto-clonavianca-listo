// Componente de carrusel de fechas + precio (estilo aerolínea).
// Uso:
//   const picker = createDateCarousel('#date-picker-ida', data, { onChange: cb, locale:'es-CO', currency:'COP' });
//   data = [ { date:'2025-08-31', price:540490, selected:true }, ... ]
// API:
//   picker.setData(nuevosDatos)
//   picker.getSelected() -> { index, date, price, unavailable }