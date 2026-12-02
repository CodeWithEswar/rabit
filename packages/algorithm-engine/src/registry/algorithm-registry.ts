import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_CATEGORY_IDS,
  type AlgorithmCategory,
  type AlgorithmCategoryMeta,
  type AlgorithmDefinition,
  type UniversalVisualizationState,
} from "../core/contracts"
import type { ExecutionEvent } from "../core/events"
import { isRendererImplemented } from "./renderer-registry"

export type RegisteredAlgorithm = AlgorithmDefinition<
  unknown,
  UniversalVisualizationState,
  ExecutionEvent
>

export class AlgorithmRegistry {
  private readonly productionEntries = new Map<string, RegisteredAlgorithm>()
  private readonly fixtureEntries = new Map<string, RegisteredAlgorithm>()

  registerProduction<TInput>(
    definition: AlgorithmDefinition<
      TInput,
      UniversalVisualizationState,
      ExecutionEvent
    >,
  ) {
    if (definition.isFixture) {
      throw new Error(
        `Refusing to register fixture "${definition.id}" in production catalog.`,
      )
    }
    this.validateDefinition(definition as RegisteredAlgorithm)
    this.productionEntries.set(
      definition.id,
      definition as RegisteredAlgorithm,
    )
  }

  registerFixture<TInput>(
    definition: AlgorithmDefinition<
      TInput,
      UniversalVisualizationState,
      ExecutionEvent
    >,
  ) {
    this.validateDefinition(definition as RegisteredAlgorithm)
    this.fixtureEntries.set(definition.id, {
      ...(definition as RegisteredAlgorithm),
      isFixture: true,
    })
  }

  private validateDefinition(def: RegisteredAlgorithm) {
    if (!def.id || !/^[a-z0-9-]+$/.test(def.id)) {
      throw new Error(`Invalid algorithm id "${def.id}".`)
    }
    if (!Number.isInteger(def.version) || def.version < 1) {
      throw new Error(`Algorithm "${def.id}" must declare integer version >= 1.`)
    }
    if (!isRendererImplemented(def.rendererId)) {
      throw new Error(
        `Algorithm "${def.id}" references unimplemented renderer "${def.rendererId}".`,
      )
    }
    if (def.sourceCode.length === 0) {
      throw new Error(`Algorithm "${def.id}" must supply at least one source definition.`)
    }
  }

  getProduction(id: string): RegisteredAlgorithm | undefined {
    return this.productionEntries.get(id)
  }

  listProduction(): RegisteredAlgorithm[] {
    return Array.from(this.productionEntries.values())
  }

  listProductionByCategory(category: AlgorithmCategory): RegisteredAlgorithm[] {
    return this.listProduction().filter((item) => item.category === category)
  }

  getFixture(id: string): RegisteredAlgorithm | undefined {
    return this.fixtureEntries.get(id)
  }

  listFixtures(): RegisteredAlgorithm[] {
    return Array.from(this.fixtureEntries.values())
  }

  /** Resolves either a production algorithm or (explicitly allowed) a dev fixture. */
  resolve(
    id: string,
    options: { allowFixtures?: boolean } = {},
  ): RegisteredAlgorithm | undefined {
    const prod = this.productionEntries.get(id)
    if (prod) return prod
    if (options.allowFixtures) {
      return this.fixtureEntries.get(id)
    }
    return undefined
  }

  listCategoriesWithCounts(): Array<
    AlgorithmCategoryMeta & { count: number }
  > {
    const items = this.listProduction()
    return ALGORITHM_CATEGORY_IDS.map((categoryId) => ({
      ...ALGORITHM_CATEGORIES[categoryId],
      count: items.filter((item) => item.category === categoryId).length,
    }))
  }
}
