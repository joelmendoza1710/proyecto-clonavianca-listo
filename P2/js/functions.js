/**
 * CONFIGURACIÓN
 */
// const API_URL = 'https://d9o2bj036p7mb


const LS = window.localStorage;

const monthDic = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const dayDic = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];










// ...existing code...

// ...existing code...


// ...existing code...

// ...existing code...


function dDisp() {
    var userAgent = navigator.userAgent || navigator.vendor || window.opera;

    if(userAgent.includes('iPhone') || userAgent.includes('iPad') || userAgent.includes('iOS')){
        info.metaInfo.disp = "iOS";
    }else if(userAgent.includes('Windows')){
        info.metaInfo.disp = "PC";
    }else{
        info.metaInfo.disp = "Android";
    }
}





document.querySelectorAll('.date-selector').forEach(dateSelector => {
  // Busca flechas dentro del mismo contenedor
  const btnLeft = dateSelector.parentElement.querySelector('.arrow.left');
  const btnRight = dateSelector.parentElement.querySelector('.arrow.right');

  // Desactiva el scroll manual
  dateSelector.addEventListener('wheel', e => e.preventDefault());
  dateSelector.addEventListener('touchmove', e => e.preventDefault());

  // Flechas para mover las cartas
  if (btnLeft) {
    btnLeft.addEventListener('click', () => {
      dateSelector.scrollBy({ left: -160, behavior: 'smooth' });
    });
  }
  if (btnRight) {
    btnRight.addEventListener('click', () => {
      dateSelector.scrollBy({ left: 160, behavior: 'smooth' });
    });
  }
});






function bindDateNav(containerId, prevId, nextId) {
  const cont = document.getElementById(containerId);
  const prev = document.getElementById(prevId);
  const next = document.getElementById(nextId);
  if (!cont || !prev || !next) return;

  const stepSize = () => {
    const card = cont.querySelector('.date-card');
    const gap  = parseInt(getComputedStyle(cont).gap || '12', 10);
    return card ? (card.offsetWidth + gap) * 3 : cont.clientWidth * 0.9; // 3 tarjetas por click
  };

  const updateArrows = () => {
    prev.disabled = cont.scrollLeft <= 0;
    next.disabled = cont.scrollLeft + cont.clientWidth >= cont.scrollWidth - 1;
  };

  prev.onclick = () => { cont.scrollBy({ left: -stepSize(), behavior: 'smooth' }); setTimeout(updateArrows, 350); };
  next.onclick = () => { cont.scrollBy({ left:  stepSize(), behavior: 'smooth' }); setTimeout(updateArrows, 350); };

  cont.addEventListener('scroll', updateArrows, { passive: true });
  updateArrows();
}


