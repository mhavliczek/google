// =====================================================
// 🔐 Función helper para cargar scripts con Trusted Types
// =====================================================
function loadScriptTrusted(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    
    // 🛡️ Verificar si Trusted Types está disponible
    if (window.trustedTypes && trustedTypes.createPolicy) {
      try {
        // Crear política (solo funciona si la página lo permite)
        const policy = trustedTypes.createPolicy('educationalPolicy', {
          createScriptURL: (input) => {
            // ✅ Validar que la URL sea de una fuente confiable
            const allowed = [
              'https://cdnjs.cloudflare.com/ajax/libs/jspdf/'
            ];
            if (allowed.some(prefix => input.startsWith(prefix))) {
              return input; // URL confiable
            }
            throw new Error(`URL no permitida: ${input}`);
          }
        });
        
        // Usar la política para obtener un TrustedScriptURL
        script.src = policy.createScriptURL(url);
        
      } catch (policyError) {
        console.warn('⚠️ No se pudo crear política Trusted Types:', policyError.message);
        console.warn('🔄 Intentando con método estándar (puede ser bloqueado)...');
        script.src = url; // Fallback (será bloqueado si hay CSP estricto)
      }
    } else {
      // 🔄 Trusted Types no está activo: usar método estándar
      script.src = url;
    }
    
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${url}`));
    
    document.body.appendChild(script);
  });
}

// =====================================================
// 🎯 Tu lógica original, encapsulada en una función
// =====================================================
async function generatePDF() {
  try {
    // 1️⃣ Cargar jsPDF de forma segura
    await loadScriptTrusted('https://cdnjs.cloudflare.com/ajax/libs/jspdf/1.5.3/jspdf.debug.js');
    
    // 2️⃣ Esperar un tick para que el script se ejecute completamente
    await new Promise(res => setTimeout(res, 100));
    
    // 3️⃣ Acceder a jsPDF (versión 1.5.3 usa ventana global directamente)
    if (typeof jsPDF === 'undefined') {
      throw new Error('jsPDF no se cargó correctamente');
    }
    
    let pdf = new jsPDF();
    let elements = document.getElementsByTagName("img");
    let addedImages = 0;
    
    for (let i in elements) {
      let img = elements[i];
      // Saltar si no es un objeto HTMLElement válido
      if (!(img instanceof HTMLImageElement)) continue;
      
      console.log("add img ", img.src);
      
      if (!/^blob:/.test(img.src)) {
        console.log("invalid src - no es blob");
        continue;
      }
      
      try {
        let can = document.createElement('canvas');
        let con = can.getContext("2d");
        can.width = img.naturalWidth || img.width;
        can.height = img.naturalHeight || img.height;
        
        // Dibujar imagen en canvas
        con.drawImage(img, 0, 0, can.width, can.height);
        let imgData = can.toDataURL("image/jpeg", 1.0);
        
        // Agregar al PDF
        pdf.addImage(imgData, 'JPEG', 10, 10, 
          pdf.internal.pageSize.getWidth() - 20, 
          pdf.internal.pageSize.getHeight() - 20);
        
        addedImages++;
        
        // Agregar nueva página si no es la última imagen válida
        if (addedImages < Array.from(elements).filter(e => 
          e instanceof HTMLImageElement && /^blob:/.test(e.src)
        ).length) {
          pdf.addPage();
        }
      } catch (canvasError) {
        console.error("❌ Error procesando imagen:", canvasError);
        // Continuar con la siguiente imagen
      }
    }
    
    if (addedImages === 0) {
      throw new Error('No se encontraron imágenes blob válidas para convertir');
    }
    
    // 4️⃣ Guardar PDF
    pdf.save("download.pdf");
    console.log("✅ PDF generado exitosamente");
    
  } catch (error) {
    console.error("❌ Error en generatePDF:", error);
    alert(`Error: ${error.message}\nRevisa la consola (F12) para más detalles.`);
  }
}

// =====================================================
// 🚀 Ejecutar la función
// =====================================================
generatePDF();