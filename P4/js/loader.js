document.addEventListener('DOMContentLoaded', () => {
  const loader = document.querySelector('.loader');

  setTimeout(() => {
    document.body.classList.remove('sb-hidden');
    loader.classList.remove('show');
  }, 2500); // Mostrar el loader por 2.5 segundos
});