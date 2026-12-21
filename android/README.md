# Tela Fosca — Projeto Android (Moto G20)

Aplicativo Android nativo em Kotlin para o Motorola Moto G20 (`720 × 1600`, proporção `20:9`) com duas opções:

1. **Tela cheia real (`FullscreenVideoActivity`)**: abra qualquer vídeo da galeria pelo app (ou via **Abrir com → Tela Fosca**) e alterne entre **Preencher (Zoom)**, **Esticar (100%)** e **Ajustar (Fosco)**, estendendo até ao redor do entalhe em gota.
2. **Atalho para Tela Cheia por app no Moto G20**: abre diretamente os ajustes de Tela do Android 11 para forçar aplicativos/jogos compatíveis em 20:9.
3. **Barras laterais foscas (`MatteOverlayService`)**: sobreposição opcional de cor fosca com textura leve sobre apps que não permitem zoom.

> **Nota do Android 11:** por segurança do sistema, nenhum aplicativo comum consegue esticar ou dar zoom dentro da janela de outro app fechado (como jogos ou Netflix).
