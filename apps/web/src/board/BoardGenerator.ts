import { generateBoardGraph } from '@veyra/engine';
import type { BoardConfiguration, BoardGraph } from './BoardTypes';

/**
 * Delegates adaptive board generation to @veyra/engine so frontend previews
 * and match state share the exact same deterministic graph topologies.
 */
export class BoardGenerator {
  public static generate(config: BoardConfiguration): BoardGraph {
    return generateBoardGraph(config);
  }
}
