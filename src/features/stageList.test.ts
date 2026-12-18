import { describe, expect, it } from 'vitest'
import { addStage, defaultStages, moveStage, removeStage, renameStage, stageName, toItems, toLabels } from './stageList'

const four = toItems(defaultStages)
const labels = (items: { label: string }[]) => items.map((s) => s.label)

describe('toItems and toLabels', () => {
  it('gives each label a stable id from 1', () => {
    expect(four.map((s) => s.id)).toEqual([1, 2, 3, 4])
  })

  it('trims labels and drops blank ones', () => {
    expect(toLabels([{ id: 1, label: ' Waiting ' }, { id: 2, label: '  ' }, { id: 3, label: 'Born' }])).toEqual(['Waiting', 'Born'])
  })
})

describe('moveStage', () => {
  it('moves a stage up or down by one place, with its id', () => {
    expect(labels(moveStage(four, 1, -1))).toEqual(['Labor started', 'Waiting', 'At the hospital', 'Baby is here!'])
    expect(moveStage(four, 1, 1).map((s) => s.id)).toEqual([1, 3, 2, 4])
  })

  it('changes nothing past either end', () => {
    expect(moveStage(four, 0, -1)).toEqual(four)
    expect(moveStage(four, 3, 1)).toEqual(four)
  })
})

describe('addStage', () => {
  it('adds a trimmed stage at the end with a new id', () => {
    const added = addStage(four, '  Home ')
    expect(added.at(-1)).toEqual({ id: 5, label: 'Home' })
  })

  it('starts ids at 1 on an empty list, and ignores a blank label', () => {
    expect(addStage([], 'Waiting')).toEqual([{ id: 1, label: 'Waiting' }])
    expect(addStage(four, '   ')).toEqual(four)
  })
})

describe('removeStage', () => {
  it('removes the stage at the index', () => {
    expect(labels(removeStage(four, 0))).toEqual(['Labor started', 'At the hospital', 'Baby is here!'])
  })

  it('keeps at least 2 stages', () => {
    const two = toItems(['Waiting', 'Born'])
    expect(removeStage(two, 0)).toEqual(two)
  })
})

describe('renameStage', () => {
  it('changes only the label at the index', () => {
    expect(renameStage(four, 2, 'At the birth center')[2]).toEqual({ id: 3, label: 'At the birth center' })
    expect(renameStage(four, 2, 'x')[1]).toEqual(four[1])
  })
})

describe('stageName', () => {
  it('uses the trimmed label, or the stage number for a blank row', () => {
    expect(stageName(' Waiting ', 0)).toBe('Waiting')
    expect(stageName('   ', 2)).toBe('Stage 3')
  })
})
