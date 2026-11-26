const { createApp, nextTick } = Vue;

createApp({
  data() {
    return {
      alumnos: JSON.parse(localStorage.getItem("alumnos")) || [],
      nuevo: { nombre: "" },
      buscar: "",
      mensaje: "",
      alumnoqr: null,
      scanner: null,
      procesando: false
    };
  },
  computed: {
    alumnosFiltrados() {
      return this.alumnos.filter(alumno =>
        alumno.nombre.toLowerCase().includes(this.buscar.toLowerCase())
      );
    }
  },
  watch: {
    // Guarda automáticamente cualquier cambio en la lista o dentro de cada alumno
    alumnos: {
      handler(nuevaLista) {
        localStorage.setItem("alumnos", JSON.stringify(nuevaLista));
      },
      deep: true
    }
  },
  methods: {
    agregarAlumno() {
      if (!this.nuevo.nombre.trim()) {
        alert("Ingresa el nombre del alumno");
        return;
      }
      this.alumnos.push({
        id: Date.now(),
        nombre: this.nuevo.nombre.trim(),
        atendido: false
      });
      this.nuevo.nombre = "";
    },
    marcarAtendido(alumno) {
      if (alumno.atendido) {
        this.mensaje = "Este alumno ya fue atendido";
        return;
      }
      alumno.atendido = true;
      this.mensaje = alumno.nombre + " ha sido atendido";
    },
    buscarporqr(codigo) {
      const alumno = this.alumnos.find(
        alumno => String(alumno.id) === codigo.trim()
      );
      if (!alumno) {
        this.mensaje = "Alumno no encontrado";
        return;
      }
      if (alumno.atendido) {
        this.mensaje = alumno.nombre + " ya fue atendido";
        return;
      }
      this.marcarAtendido(alumno);
    },
    async iniciarScanner() {
      if (this.scanner) return;
      this.scanner = new Html5Qrcode("reader");
      try {
        await this.scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          codigo => {
            if (this.procesando) return;
            this.procesando = true;
            this.buscarporqr(codigo);
            setTimeout(() => {
              this.procesando = false;
            }, 2000);
          }
        );
      } catch (error) {
        this.scanner = null;
        this.mensaje = "No se pudo activar la cámara";
      }
    },
    async detenerScanner() {
      if (this.scanner) {
        try {
          await this.scanner.stop();
          await this.scanner.clear();
        } catch (error) {}
        this.scanner = null;
      }
    },
    async generarqr(alumno) {
      this.alumnoqr = alumno;
      await nextTick();
      const contenedor = document.getElementById("codigoQR");
      contenedor.innerHTML = "";
      new QRCode(contenedor, {
        text: String(alumno.id),
        width: 200,
        height: 200
      });
    },
    // Descarga un archivo .json con todos los alumnos
    exportarDatos() {
      const datos = JSON.stringify(this.alumnos, null, 2);
      const blob = new Blob([datos], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `alumnos_${new Date().toISOString().slice(0, 10)}.json`;
      enlace.click();
      URL.revokeObjectURL(url);
    },
    // Carga un archivo .json previamente guardado
    importarDatos(evento) {
      const archivo = evento.target.files[0];
      if (!archivo) return;

      const lector = new FileReader();
      lector.onload = (e) => {
        try {
          const datosImportados = JSON.parse(e.target.result);
          if (Array.isArray(datosImportados)) {
            this.alumnos = datosImportados;
            this.mensaje = "Datos cargados correctamente";
          } else {
            alert("El archivo no tiene el formato correcto");
          }
        } catch (error) {
          alert("Error al leer el archivo");
        }
        evento.target.value = ""; // Limpia el input por si vuelves a subir el mismo archivo
      };
      lector.readAsText(archivo);
    }
  },
  beforeUnmount() {
    this.detenerScanner();
  }
}).mount("#app");
