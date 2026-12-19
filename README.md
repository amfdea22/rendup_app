# RendUP App

Aplicativo mobile e web do **RendUP Investimentos** construído com **React Native + Expo + TypeScript**, sincronizado em tempo real com o servidor local do **RendUP Web**.

## Funcionalidades
- **Abertura animada (Splash)** + **Login / Criar Conta** (com opção de modo visitante).
- **Início:** cotações ao vivo da B3, busca rápida de tickers, rankings de FIIs (*Maiores DYs*, *Populares*, *DY Mensal*) e Agenda de Dividendos B3.
- **Explorar:** catálogo de FIIs da B3 com filtro por segmento, **Favoritos** e **Preço-Alvo (Teto)** com alerta de *Abaixo do Alvo*.
- **Simulador Bola de Neve:** projeção de cotas inteiras, reinvestimento de dividendos e cálculo do Número Mágico.
- **Carteira (8 módulos + gráficos SVG):** Resumo, Posições, Proventos, Patrimônio, Rentabilidade (vs CDI), Análise (Score), Lançamentos e Metas — com sincronização automática com o RendUP Web, botão **Sincronizar B3**, criação/exclusão de lançamentos, metas e novas carteiras.
- **Conta:** perfil sincronizado, Login/Cadastro/Logout, alternância **Modo Claro / Escuro** e **Modo Privacidade** (`R$ •••••`).

## Como executar
```bash
npm install
npm start        # Expo Go (Android / iOS)
npm run web      # Preview Web (http://localhost:8081)
```

Para conectar ao servidor RendUP em um celular físico na mesma rede Wi-Fi, defina:
```bash
EXPO_PUBLIC_RENDUP_API_URL=http://<SEU_IP_LOCAL>:8765
```
