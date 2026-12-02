import "/js/vendor.js"
import "/componentes/navbar/navbar.js";
import "/componentes/Footer/footer-loader.js";

import "./hero.js";
import "./categorias.js";

import("/agente-ironcito/js/ironcito-agente.js").catch(() => { });

const toastSesion = document.getElementById("toastSesion");
const mensajeSesion = sessionStorage.getItem("mensajeSesion");

if (toastSesion && mensajeSesion) {

   toastSesion.innerHTML = `
       <div class="toast-apex">
          <span class="toast-icono">✓</span>
          <span>${mensajeSesion}</span>
       </div>
    `;

    toastSesion.classList.remove("d-none");

    sessionStorage.removeItem("mensajeSesion");

    setTimeout(() => {
        toastSesion.classList.add("d-none");
    }, 3000);
}