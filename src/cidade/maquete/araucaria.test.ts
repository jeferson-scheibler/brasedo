import { Mesh, type DataTexture, type Group } from 'three'
import { describe, expect, it } from 'vitest'
import { MATA, plantarAraucaria, texturaGrimpa, texturaMata } from './araucaria'
import { criarMateriais, criarTexturas } from './materiais'
import { Pecas, SO_VISTA } from './pecas'

const clima = { acesas: { value: 1 }, roida: { value: 0 }, tempo: { value: 0 } }
const materiais = criarMateriais({ texturas: criarTexturas(), clima })

const plantar = (semente: string) => {
  const pecas = new Pecas()
  plantarAraucaria(pecas, 0, 0, 6, semente)
  return pecas.montar(materiais)
}
const parte = (arvore: Group, nome: string) => {
  const malha = arvore.getObjectByName(nome)
  if (!(malha instanceof Mesh)) throw new Error(`Faltou ${nome}`)
  return malha as Mesh
}
const altura = (malha: Mesh) => {
  malha.geometry.computeBoundingBox()
  const caixa = malha.geometry.boundingBox
  return [caixa?.min.y ?? NaN, caixa?.max.y ?? NaN] as const
}
const opacos = ({ image }: DataTexture, de = 0, ate = 1) => {
  const { data, width, height } = image as { data: Uint8Array; width: number; height: number }
  let cheios = 0
  for (let y = 0; y < height; y++) {
    for (let x = Math.floor(de * width); x < ate * width; x++) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 128) cheios++
    }
  }
  return cheios / (height * width * (ate - de))
}

describe('Araucária', () => {
  it('tem tronco até o chão e copa só no alto', () => {
    const arvore = plantar('a')
    expect(altura(parte(arvore, 'casca'))[0]).toBeCloseTo(0, 1)
    const [baixo, cima] = altura(parte(arvore, 'grimpa'))
    expect(baixo).toBeGreaterThan(2)
    expect(cima).toBeGreaterThan(5.8)
  })

  it('repete a árvore com a mesma semente e varia com outra', () => {
    const pontos = (semente: string) =>
      Array.from(parte(plantar(semente), 'grimpa').geometry.getAttribute('position').array)
    expect(pontos('a')).toEqual(pontos('a'))
    expect(pontos('a')).not.toEqual(pontos('b'))
  })

  it('deixa a folhagem fora do reflexo do rio', () => {
    expect(parte(plantar('a'), 'grimpa').layers.isEnabled(SO_VISTA)).toBe(true)
    expect(parte(plantar('a'), 'grimpa').layers.isEnabled(0)).toBe(false)
  })

  it('desenha folhagem vazada em todos os retratos', () => {
    const mata = texturaMata()
    const trechos = Array.from({ length: MATA.especies }, (_, i) =>
      opacos(mata, i / MATA.especies, (i + 1) / MATA.especies),
    )
    for (const cheio of [opacos(texturaGrimpa()), ...trechos]) {
      expect(cheio).toBeGreaterThan(0.04)
      expect(cheio).toBeLessThan(0.8)
    }
  })
})
