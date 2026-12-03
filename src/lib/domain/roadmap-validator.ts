import { CareerRoadmap, RoadmapValidationResult } from "@/types/career-ops";

/**
 * Validates a CareerRoadmap as a strict Directed Acyclic Graph (DAG):
 * - Unique milestone IDs and unique task IDs
 * - Strictly ascending phase order
 * - Valid positive task/milestone hour allocations
 * - Zero unknown prerequisite milestone references
 * - Zero self-loops or circular prerequisite dependencies (3-color DFS)
 */
export function validateRoadmapGraph(roadmap: CareerRoadmap): RoadmapValidationResult {
  const errors: string[] = [];
  const duplicateIds: string[] = [];
  const unknownPrerequisiteRefs: string[] = [];

  const milestoneIds = new Set<string>();
  const taskIds = new Set<string>();
  const phaseOrders = new Set<number>();

  const sortedPhases = [...roadmap.phases].sort((a, b) => a.order - b.order);

  for (const phase of sortedPhases) {
    if (phaseOrders.has(phase.order)) {
      errors.push(`Duplicate phase order detected: ${phase.order} (${phase.title}).`);
    }
    phaseOrders.add(phase.order);

    for (const ms of phase.milestones) {
      if (milestoneIds.has(ms.id)) {
        duplicateIds.push(ms.id);
        errors.push(`Duplicate milestone ID: "${ms.id}".`);
      }
      milestoneIds.add(ms.id);

      if (ms.estimatedHours <= 0) {
        errors.push(`Milestone "${ms.id}" must have positive estimatedHours.`);
      }

      for (const task of ms.tasks) {
        if (taskIds.has(task.id)) {
          duplicateIds.push(task.id);
          errors.push(`Duplicate task ID: "${task.id}".`);
        }
        taskIds.add(task.id);

        if (task.estimatedHours <= 0) {
          errors.push(`Task "${task.id}" must have positive estimatedHours.`);
        }
      }
    }
  }

  const adj = new Map<string, string[]>();
  const phaseIndexByMilestone = new Map<string, number>();
  sortedPhases.forEach((p, idx) => {
    p.milestones.forEach((m) => {
      phaseIndexByMilestone.set(m.id, idx);
    });
  });

  for (const phase of sortedPhases) {
    for (const ms of phase.milestones) {
      const deps: string[] = [];
      for (const prereqId of ms.prerequisiteMilestoneIds) {
        if (prereqId === ms.id) {
          errors.push(`Milestone "${ms.id}" cannot depend on itself.`);
          continue;
        }
        if (!milestoneIds.has(prereqId)) {
          unknownPrerequisiteRefs.push(prereqId);
          errors.push(
            `Milestone "${ms.id}" references unknown prerequisite "${prereqId}".`
          );
          continue;
        }
        const msPhaseIdx = phaseIndexByMilestone.get(ms.id) ?? 0;
        const prereqPhaseIdx = phaseIndexByMilestone.get(prereqId) ?? 0;
        if (prereqPhaseIdx > msPhaseIdx) {
          errors.push(
            `Milestone "${ms.id}" depends on a later-phase milestone "${prereqId}".`
          );
        }
        deps.push(prereqId);
      }
      adj.set(ms.id, deps);
    }
  }

  // 3-color DFS cycle detection: 0 = unvisited, 1 = visiting, 2 = visited
  const color = new Map<string, 0 | 1 | 2>();
  let hasCycle = false;

  const visit = (nodeId: string, stack: string[]) => {
    color.set(nodeId, 1);
    for (const dep of adj.get(nodeId) ?? []) {
      const depColor = color.get(dep) ?? 0;
      if (depColor === 1) {
        hasCycle = true;
        const cycleStart = stack.indexOf(dep);
        const cyclePath = [...stack.slice(Math.max(0, cycleStart)), nodeId, dep].join(" -> ");
        errors.push(`Circular prerequisite dependency detected: ${cyclePath}.`);
      } else if (depColor === 0) {
        visit(dep, [...stack, nodeId]);
      }
    }
    color.set(nodeId, 2);
  };

  for (const id of milestoneIds) {
    if ((color.get(id) ?? 0) === 0) {
      visit(id, []);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    hasCycle,
    unknownPrerequisiteRefs,
    duplicateIds
  };
}
