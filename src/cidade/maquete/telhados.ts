import {
  ConeGeometry,
  CylinderGeometry,
  CircleGeometry,
  LatheGeometry,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three'
import type { Bairro } from '../../estante/estante'
import { VELA } from './materiais'
import { arco, caixa, extrudar, laje, molduraArco, type Pecas } from './pecas'

export interface Telhado {
  altura: number
  /** De onde sai fumaça. */
  chamine?: [number, number, number]
  /** Topo do mastro da bandeira. */
  mastro?: [number, number, number]
}

interface Medidas {
  l: number
  p: number
  cor: string
  sorte: number
}

const OURO = '#d3a350'

function clarao(pecas: Pecas, tamanho: number, x: number, y: number, z: number, sorte: number) {
  pecas.por('halo', new PlaneGeometry(tamanho, tamanho), VELA, { x, y, z, sorte })
}

/** Um livro aberto, virado para baixo, faz as duas águas. */
function livroAberto(pecas: Pecas, { l, p, cor, sorte }: Medidas): Telhado {
  const meia = l / 2 + 0.17
  const sobe = l * 0.62
  const agua = Math.hypot(meia, sobe)
  const angulo = Math.atan2(sobe, meia)
  const fundo = p + 0.42
  const meio = -p / 2 + 0.08
  for (const lado of [-1, 1]) {
    const giroZ = -lado * angulo
    const nx = lado * Math.sin(angulo)
    const ny = Math.cos(angulo)
    const camada = (altura: number) => ({
      giroZ,
      x: (lado * meia) / 2 + nx * altura,
      y: sobe / 2 + ny * altura,
      z: meio,
    })
    pecas.por('folhas', caixa(agua - 0.1, 0.13, fundo - 0.1), '#ffffff', camada(0.03))
    pecas.por('tinta', caixa(agua, 0.05, fundo), '#6b2a22', camada(0.12))
    for (const z of [-fundo / 2 + 0.12, fundo / 2 - 0.12]) {
      const filete = camada(0.147)
      pecas.por('ouro', caixa(agua - 0.16, 0.012, 0.025), OURO, { ...filete, z: meio + z })
    }
  }
  pecas.por('tinta', new CylinderGeometry(0.085, 0.085, fundo, 12), '#6b2a22', {
    giroX: Math.PI / 2,
    y: sobe + 0.09,
    z: meio,
  })
  for (const z of [-0.36, -0.12, 0.12, 0.36]) {
    pecas.por('ouro', new CylinderGeometry(0.096, 0.096, 0.035, 12), OURO, {
      giroX: Math.PI / 2,
      y: sobe + 0.09,
      z: meio + z * fundo,
    })
  }
  const empena = new Shape([
    new Vector2(-l / 2, 0),
    new Vector2(l / 2, 0),
    new Vector2(0, sobe * 0.93),
  ])
  pecas.por('tecido', extrudar(empena, p), cor, { z: -p })
  pecas.por('ouro', new TorusGeometry(l * 0.12, 0.02, 8, 20), OURO, { y: sobe * 0.36, z: 0.02 })
  pecas.por('vidro', new CircleGeometry(l * 0.12, 20), VELA, { y: sobe * 0.36, z: 0.015, sorte })
  clarao(pecas, l * 0.9, 0, sobe * 0.36, 0.08, sorte)
  const x = l * 0.27
  const z = -p * 0.55
  pecas
    .por('pedra', caixa(0.2, sobe * 0.95, 0.24), '#c0765f', { x, y: sobe * 0.85, z })
    .por('tinta', caixa(0.27, 0.06, 0.31), '#e6cfae', { x, y: sobe * 1.33, z })
  return { altura: sobe * 1.36, chamine: [x, sobe * 1.4, z] }
}

function torre(pecas: Pecas, { l, p, sorte }: Medidas): Telhado {
  const altura = l * 1.25 + 0.35
  const FIADAS = 9
  const perfil: Vector2[] = []
  for (let i = 0; i < FIADAS; i++) {
    const raio = (t: number) => (1 - t) ** 1.35 + 0.012
    perfil.push(new Vector2(raio(i / FIADAS) + 0.03, (i / FIADAS) * altura))
    perfil.push(new Vector2(raio((i + 1) / FIADAS) + 0.045, ((i + 0.94) / FIADAS) * altura))
  }
  perfil.push(new Vector2(0, altura))
  const cone = new LatheGeometry(perfil, 4).toNonIndexed()
  cone.rotateY(Math.PI / 4)
  cone.scale((l / 2 + 0.13) * Math.SQRT2, 1, (p / 2 + 0.14) * Math.SQRT2)
  cone.computeVertexNormals()
  const z = -p / 2 + 0.06
  pecas.por('tinta', cone, '#50707f', {
    z,
    sombra: (_, y) => (Math.floor((y / altura) * FIADAS + 0.02) % 2 ? 1 : 0.8),
  })
  const agua = l * 0.17
  const frente = 0.02
  pecas
    .por('tecido', extrudar(arco(agua * 1.7, agua * 2.5), 0.5), '#d3bd95', {
      y: 0.05,
      z: frente - 0.5,
    })
    .por('vidro', extrudar(arco(agua, agua * 1.8), 0.01), VELA, { y: 0.16, z: frente, sorte })
    .por('ouro', extrudar(molduraArco(agua, agua * 1.8, 0.025), 0.03), OURO, { y: 0.16, z: frente })
  clarao(pecas, l * 0.8, 0, 0.35, frente + 0.08, sorte)
  pecas
    .por('ouro', new SphereGeometry(0.065, 12, 10), OURO, { y: altura + 0.02, z })
    .por('ouro', new CylinderGeometry(0.014, 0.02, 0.62, 8), OURO, { y: altura + 0.32, z })
    .por('ouro', new SphereGeometry(0.03, 8, 8), OURO, { y: altura + 0.65, z })
  return { altura: altura + 0.7, mastro: [0, altura + 0.6, z] }
}

function cupula(pecas: Pecas, { l, p, sorte }: Medidas): Telhado {
  const altura = l * 0.62
  const z = -p / 2 + 0.05
  const escala = [l / 2 + 0.02, altura, p / 2 + 0.02] as const
  pecas.por('tinta', laje(l, 0.16, p, 0.03), '#d3bd95')
  const casca = new SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  pecas.por('tinta', casca.scale(...escala), '#5b8574', {
    y: 0.16,
    z,
    sombra: (_, y) => 0.72 + (0.38 * y) / altura,
  })
  for (let i = 0; i < 6; i++) {
    const costela = new TorusGeometry(1.005, 0.022, 6, 24, Math.PI)
    costela.rotateY((i * Math.PI) / 6)
    pecas.por('ouro', costela.scale(...escala), OURO, { y: 0.16, z })
  }
  const topo = altura + 0.14
  pecas
    .por('tinta', new CylinderGeometry(0.2, 0.24, 0.07, 10), '#d3bd95', { y: topo + 0.03, z })
    .por('vidro', new CylinderGeometry(0.115, 0.115, 0.24, 10), VELA, { y: topo + 0.18, z, sorte })
    .por('tinta', new ConeGeometry(0.21, 0.2, 10), '#4c7263', { y: topo + 0.4, z })
    .por('ouro', new SphereGeometry(0.04, 10, 8), OURO, { y: topo + 0.53, z })
  for (let i = 0; i < 5; i++) {
    const volta = (i * Math.PI * 2) / 5
    pecas.por('tinta', new CylinderGeometry(0.018, 0.018, 0.25, 6), '#d3bd95', {
      x: Math.cos(volta) * 0.14,
      y: topo + 0.18,
      z: z + Math.sin(volta) * 0.14,
    })
  }
  clarao(pecas, 0.9, 0, topo + 0.18, z + 0.22, sorte)
  return { altura: topo + 0.6 }
}

/** Lucernas em dente de serra, com o vidro voltado para a rua. */
function serra(pecas: Pecas, { l, p, sorte }: Medidas): Telhado {
  const largura = l / 2 + 0.06
  const altura = 0.52
  const fundo = p + 0.14
  for (const lado of [0, 1]) {
    const x = -l / 2 - 0.06 + lado * largura
    const dente = new Shape([
      new Vector2(0, 0),
      new Vector2(largura, 0),
      new Vector2(largura, altura),
      new Vector2(largura - 0.05, altura),
    ])
    pecas.por('tinta', extrudar(dente, fundo), '#2b4a42', { x, z: -fundo + 0.1 })
    const face = x + largura
    const giroY = Math.PI / 2
    pecas.por('vidro', new PlaneGeometry(fundo - 0.2, altura - 0.14), VELA, {
      giroY,
      x: face + 0.008,
      y: altura / 2,
      z: -fundo / 2 + 0.1,
      sorte,
    })
    for (let i = 0; i <= 5; i++) {
      pecas.por('tinta', caixa(0.03, altura - 0.08, 0.03), '#dfe8cf', {
        x: face + 0.012,
        y: altura / 2,
        z: 0.1 - 0.1 - ((fundo - 0.2) * i) / 5,
      })
    }
    pecas.por('ouro', caixa(0.09, 0.045, fundo + 0.05), OURO, {
      x: face - 0.02,
      y: altura + 0.01,
      z: -fundo / 2 + 0.1,
    })
    const luneta = new Shape([
      new Vector2(largura * 0.34, 0.07),
      new Vector2(largura * 0.86, 0.07),
      new Vector2(largura * 0.86, altura * 0.72),
    ])
    pecas.por('vidro', extrudar(luneta, 0.01), VELA, { x, z: 0.1, sorte })
  }
  const x = -l * 0.24
  const z = -p * 0.62
  pecas
    .por('ouro', new CylinderGeometry(0.075, 0.09, 1.05, 14), '#c98a4b', { x, y: 0.65, z })
    .por('ouro', new CylinderGeometry(0.11, 0.11, 0.07, 14), OURO, { x, y: 1.18, z })
    .por('ouro', new CylinderGeometry(0.1, 0.1, 0.04, 14), OURO, { x, y: 0.72, z })
  return { altura: 1.2, chamine: [x, 1.28, z] }
}

const TELHADOS: Record<Bairro, (pecas: Pecas, medidas: Medidas) => Telhado> = {
  candeeiro: livroAberto,
  minuano: torre,
  querencia: cupula,
  oficina: serra,
}

export const erguerTelhado = (bairro: Bairro, pecas: Pecas, medidas: Medidas): Telhado =>
  TELHADOS[bairro](pecas, medidas)
