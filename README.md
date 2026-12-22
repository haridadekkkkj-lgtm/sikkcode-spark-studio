# Remix of Remix of Remix of Sikkdev

Crie uma aplicação web completa de um agente de desenvolvimento de IA chamado "SikkCode v1", com um design idêntico ao DeepSeek e OpenCode, minimalista, dark mode nativo e foco total em produtividade.



ESTRUTURA DE TELA E DESIGN:

1. Paleta de Cores: Fundo preto profundo (#080808), cards e painéis em cinza escuro (#121212 / #1a1a1a), bordas finas com opacidade sutil, tipografia cinza claro e branco. Sem cores berrantes, apenas um verde neon discreto para status de ativo/online.

2. Layout Centralizado: No estado inicial, a barra de prompt fica centralizada na tela de forma limpa, com branding "SpikerCode v1" no topo. Conforme o usuário interage, a interface transiciona para uma visualização de chat contínuo com histórico.

3. Seletor de Modelo e Configurações (Aparece logo acima/ao redor da barra de prompt):

   - Dropdown de modelos (Ex: "Build", "(modelos)", "Custom").



   - Botão "Marketplace" para baixar predefinições.

4. Input de Mensagem: Caixa de texto arredondada com borda sutil, suporte para anexar arquivos/código ("Pergunte qualquer coisa, cole códigos, ou para comandos..."), ícones de atalhos e botão de envio minimalista.



FUNCIONALIDADES ESSENCIAIS:

1. Tela de Configuração de Modelos (BYOK - Bring Your Own Key):

   - Modal ou aba dedicada para gerenciar modelos personalizados.

   - Campos obrigatórios: Nome do Modelo, Base URL da API e Chave de API (API Key).

   - O seletor principal da interface deve puxar dinamicamente os modelos adicionados pelo usuário.

   - tem como mudar o ícone da ia, ícone do usuário, nome do usuário e como ia chama o usuário.

2. Área de Resposta e Código:

   - Renderização limpa de blocos de código com botão de cópia rápida.

   - Suporte a múltiplos artefatos e visualização em abas.

3. Responsividade e Performance:

   - Layout fluido, adaptado para desktop e mobile, com transições suaves e sem dependências de frameworks pesados além de Tailwind CSS integrado.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a7fbd103-3706-49cd-ac4e-8b957efacf21).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
