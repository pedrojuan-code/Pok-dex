# <img width="50" height="50" alt="image" src="https://github.com/user-attachments/assets/b05a69c6-f4d6-425a-8ebb-774bc7053ed4" />Pokédex — Catálogo de Pokémon

## 📌 Apresentação do Projeto

O projeto **Pokédex** consiste no desenvolvimento de uma aplicação web que permite consultar e explorar informações sobre os Pokémon existentes no universo Pokémon.

A aplicação utilizará a **PokéAPI**, uma API pública e gratuita que disponibiliza informações sobre os personagens, como nomes, números, imagens, tipos, habilidades, estatísticas e evoluções.

O objetivo é desenvolver uma plataforma intuitiva, organizada e responsiva, proporcionando uma experiência de consulta semelhante à de uma Pokédex digital.

---

## 🎯 Objetivo Geral

Desenvolver uma Pokédex utilizando JavaScript e integração com uma API externa, permitindo que os usuários pesquisem, visualizem e filtrem Pokémon de acordo com diferentes características.

### Objetivos Específicos

- Implementar uma pesquisa por nome ou número do Pokémon.
- Exibir os Pokémon disponíveis na Pokédex Nacional.
- Organizar os Pokémon de acordo com suas respectivas regiões.
- Permitir a filtragem por tipos de Pokémon.
- Apresentar informações detalhadas sobre cada Pokémon.
- Consumir dados de uma API externa utilizando JavaScript.
- Desenvolver uma interface responsiva e de fácil utilização.

---

## ⚙️ Funcionalidades

### 1. Listagem de Pokémon
Exibir os Pokémon em cards contendo:
- Imagem oficial.
- Nome.
- Número na Pokédex.
- Tipo ou tipos.

### 2. Sistema de Pesquisa
Permitir que o usuário encontre Pokémon através de:
- Nome completo.
- Parte do nome.
- Número na Pokédex.

### 3. Filtro por Região
Organizar os Pokémon de acordo com as nove regiões principais:

| Região | Geração |
|---|---|
| Kanto | 1ª |
| Johto | 2ª |
| Hoenn | 3ª |
| Sinnoh | 4ª |
| Unova | 5ª |
| Kalos | 6ª |
| Alola | 7ª |
| Galar | 8ª |
| Paldea | 9ª |

### 4. Filtro por Tipo
Permitir a visualização de Pokémon de acordo com seus tipos, como:
- Fogo
- Água
- Planta
- Elétrico
- Psíquico
- Dragão
- Sombrio
- Fantasma
- Normal
- Gelo
- Lutador
- Voador
- Terrestre
- Venenoso
- Inseto
- Pedra
- Aço
- Fada

### 5. Detalhes do Pokémon
Ao selecionar um Pokémon, serão apresentadas informações adicionais:

- Nome e número.
- Tipos.
- Altura e peso.
- Habilidades.
- Estatísticas (HP, ataque, defesa, velocidade etc.).
- Linha evolutiva.

---

## 🛠️ Tecnologias Utilizadas

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura da aplicação |
| CSS3 | Estilização e responsividade |
| JavaScript | Funcionalidades e manipulação dos dados |
| Fetch API | Comunicação com a API |
| PokéAPI | Fornecimento dos dados dos Pokémon |

### API utilizada

**PokéAPI**

Documentação oficial: https://pokeapi.co/

Endpoint principal:

`https://pokeapi.co/api/v2/`

---

## 📁 Estrutura do Projeto

```text
pokedex/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── api.js
│   ├── pokedex.js
│   ├── filtros.js
│   └── detalhes.js
│
└── assets/
    └── images/
```

---

## 🚀 Resultados Esperados

Espera-se desenvolver uma aplicação web funcional que permita consultar os Pokémon de maneira prática e organizada, utilizando informações disponibilizadas pela PokéAPI.

O projeto também tem como finalidade aplicar conhecimentos de desenvolvimento web, principalmente consumo de APIs, requisições HTTP, manipulação do DOM, funções, arrays e organização de arquivos JavaScript.

---

## 📚 Aprendizados

Durante o desenvolvimento serão trabalhados os seguintes conceitos:

- Consumo de APIs REST.
- Requisições HTTP com Fetch.
- Utilização de Async/Await.
- Manipulação de elementos HTML pelo JavaScript.
- Métodos de arrays, como `map()`, `filter()` e `find()`.
- Organização e reutilização de código.
- Desenvolvimento de interfaces responsivas.

---

## 👨‍💻 Autor

**Desenvolvido por:** [Seu nome]

**Área:** Desenvolvimento de Sistemas

**Projeto:** Pokédex — Catálogo de Pokémon

---

*desenvolvido por diversão*
