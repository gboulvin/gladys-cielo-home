# Cielo Home

Aires Cielo Home (Breez): modo, consigna, ventilador y temperatura, a través de la nube de Cielo.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Cielo Home** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Genere una clave de API en el [portal web de Cielo](https://home.cielowigle.com): abra el menú, la sección **Home Assistant** y copie la clave (una clave sirve una sola vez; para una nueva hay que revocar la anterior). Péguela en el campo **Clave de API** de la integración y guarde. **Intervalo de actualización** fija la frecuencia de lectura de la nube (mínimo 60 s, 120 s por defecto). El botón **Probar la conexión** comprueba la clave.

## Uso

Inicie una búsqueda: cada aparato Cielo (Breez Max, Breez Edge Pro, termostatos) aparece con encendido, modo, temperatura objetivo, ventilador, temperatura y humedad. Los cambios hechos en la app de Cielo o con el mando se recogen en la siguiente actualización. La integración solo usa la nube de Cielo.

## Escenas y paneles

**Disparadores:** _Modo cambiado_ y _Aparato sin conexión_, con filtro por aparato.

**Acciones:** _Controlar un aire acondicionado_ (encendido, modo, consigna, ventilador: los campos vacíos no cambian) y _Actualizar los aires acondicionados_.

**Widget:** _Aires acondicionados_ muestra temperatura, consigna y modo de cada unidad, con botón de encendido.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-cielo-home/issues).
