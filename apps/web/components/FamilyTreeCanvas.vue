<template>
  <section class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
    <header class="flex flex-col gap-3 border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div>
        <h2 class="text-sm font-semibold text-slate-900">{{ rootCow?.name || 'Family tree' }}</h2>
        <p class="mt-1 text-xs text-slate-500">{{ familyCount }} recorded {{ familyCount === 1 ? 'family member' : 'family members' }} · Select a cow to view its profile.</p>
      </div>
      <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500" aria-label="Family tree legend">
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-[#788268]" />Selected cow</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full border border-[#bdc7ad] bg-[#f2f5ec]" />Family</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full border border-dashed border-[#c9cbbf] bg-[#fafaf7]" />Unlinked parent</span>
      </div>
    </header>

    <div v-if="!rootCow" class="flex min-h-72 flex-col items-center justify-center px-5 py-12 text-center">
      <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:search-x" class="h-5 w-5" /></span>
      <h3 class="mt-3 text-sm font-semibold text-slate-800">Cow not found in this herd</h3>
      <p class="mt-1 max-w-sm text-xs leading-5 text-slate-500">Choose a cow from the selector to view its family tree.</p>
    </div>

    <div v-else-if="!hasLinkedFamily" class="flex min-h-72 flex-col items-center justify-center px-5 py-12 text-center">
      <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:git-branch" class="h-5 w-5" /></span>
      <h3 class="mt-3 text-sm font-semibold text-slate-800">No linked family records yet</h3>
      <p class="mt-1 max-w-md text-xs leading-5 text-slate-500">Add this cow’s sire or dam in its profile, or link offspring to it, and the family tree will grow here.</p>
    </div>

    <div v-else class="bg-[#fcfcfa]">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#ecece5] px-3 py-2.5 sm:px-5">
        <p class="text-xs text-slate-500">Scroll to explore the full lineage</p>
        <div class="inline-flex items-center rounded-xl border border-[#dfe2d8] bg-white p-1 shadow-sm" aria-label="Tree display controls">
          <button type="button" class="rounded-lg p-1.5 text-slate-600 transition hover:bg-[#f2f4ed] disabled:opacity-40" :disabled="zoom <= 0.6" aria-label="Zoom out" @click="changeZoom(-0.1)"><Icon name="lucide:minus" class="h-4 w-4" /></button>
          <span class="min-w-12 px-1 text-center text-xs font-semibold tabular-nums text-slate-600">{{ Math.round(zoom * 100) }}%</span>
          <button type="button" class="rounded-lg p-1.5 text-slate-600 transition hover:bg-[#f2f4ed] disabled:opacity-40" :disabled="zoom >= 1.4" aria-label="Zoom in" @click="changeZoom(0.1)"><Icon name="lucide:plus" class="h-4 w-4" /></button>
          <span class="mx-1 h-5 w-px bg-[#e8e9e1]" />
          <button type="button" class="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#4f5b44] transition hover:bg-[#f2f4ed]" aria-label="Reset zoom" @click="zoom = 1"><Icon name="lucide:scan" class="mr-1 inline h-3.5 w-3.5" />Reset</button>
        </div>
      </div>
      <div class="max-h-[68vh] overflow-auto p-3 sm:p-5">
      <svg
        class="mx-auto block max-w-none"
        :viewBox="`0 0 ${layout.width} ${layout.height}`"
        :width="layout.width * zoom"
        :height="layout.height * zoom"
        role="img"
        :aria-label="`Family tree for ${rootCow.name}`"
      >
        <defs>
          <pattern id="family-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#e9ebe4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#family-grid)" />

        <g aria-hidden="true">
          <path v-for="(link, index) in positionedLinks" :key="`link-${index}`" :d="linkPath(link)" fill="none" stroke="#cbd1c1" stroke-width="2" />
        </g>

        <g
          v-for="node in positionedNodes"
          :key="node.id"
          class="group cursor-pointer outline-none"
          role="button"
          tabindex="0"
          :aria-label="node.isPlaceholder ? `Add a profile for ${node.role}` : `${node.role}: ${node.name}`"
          @click="handleNodeActivate(node)"
          @keydown.enter.prevent="handleNodeActivate(node)"
          @keydown.space.prevent="handleNodeActivate(node)"
        >
          <title>{{ node.name }}{{ node.tag ? ` · ${node.isExternal ? 'ID' : 'Tag'} ${node.tag}` : '' }}</title>
          <rect
            :x="node.x"
            :y="node.y"
            :width="nodeWidth"
            :height="nodeHeight"
            rx="14"
            :fill="node.isRoot ? '#626b4e' : (node.isPlaceholder ? '#fafaf7' : (node.id === selectedId ? '#f2f5ec' : '#ffffff'))"
            :stroke="node.isRoot ? '#626b4e' : (node.isPlaceholder ? '#c9cbbf' : (node.id === selectedId ? '#929d7e' : '#dfe3d7'))"
            :stroke-dasharray="node.isPlaceholder ? '5 4' : undefined"
            :stroke-width="node.id === selectedId ? 2.5 : 1.5"
            class="transition-colors duration-150 group-hover:filter group-hover:brightness-[0.98]"
          />
          <text :x="node.x + 14" :y="node.y + 19" :fill="node.isRoot ? '#dce5ce' : (node.isPlaceholder ? '#89917b' : '#89917b')" class="text-[9px] font-bold uppercase tracking-[1.2px]">
            {{ node.role }}
          </text>
          <text :x="node.x + 14" :y="node.y + 41" :fill="node.isRoot ? '#ffffff' : '#273043'" class="text-[13px] font-semibold">
            {{ truncate(node.name, 21) }}
          </text>
          <text :x="node.x + 14" :y="node.y + 62" :fill="node.isRoot ? '#e5eadb' : '#77816a'" class="text-[10px]">
            {{ node.isPlaceholder ? 'Add parent profile' : [node.tag ? `${node.isExternal ? 'ID' : 'Tag'} ${node.tag}` : '', node.breed || '', node.isExternal ? 'External' : ''].filter(Boolean).join(' · ') || 'Breed not recorded' }}
          </text>
        </g>

        <text x="28" y="28" class="fill-[#89917b] text-[10px] font-bold uppercase tracking-[2px]">Ancestors</text>
        <text :x="layout.rootX" y="28" class="fill-[#89917b] text-[10px] font-bold uppercase tracking-[2px]" text-anchor="middle">Selected cow</text>
        <text :x="layout.width - 28" y="28" class="fill-[#89917b] text-[10px] font-bold uppercase tracking-[2px]" text-anchor="end">Offspring</text>
      </svg>
      <p v-if="hasUnlinkedParents" class="mt-3 rounded-xl border border-dashed border-[#dfe2d8] bg-white px-3 py-2.5 text-xs leading-5 text-slate-500">
        Select an unlinked parent to add a profile or link an existing cow.
      </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Cow } from '~/types'

interface TreeNode {
  id: string
  name: string
  tag?: string | null
  externalReference?: string | null
  breed?: string | null
  generation: number
  role: string
  isRoot?: boolean
  isPlaceholder?: boolean
  isExternal?: boolean
  parentCowId?: string
  parentRole?: 'sire' | 'dam'
  parentName?: string
}

interface TreeLink { source: string; target: string }
interface PositionedNode extends TreeNode { x: number; y: number }
interface PositionedLink { source: PositionedNode; target: PositionedNode }

const props = withDefaults(defineProps<{ cowId: string; cows: Cow[]; selectedId?: string; depth?: number }>(), { selectedId: '', depth: 3 })
const emit = defineEmits<{
  'node-click': [id: string]
  'add-parent': [parent: { cowId: string; role: 'sire' | 'dam'; name?: string }]
}>()

const handleNodeActivate = (node: PositionedNode) => {
  if (node.isPlaceholder && node.parentCowId && node.parentRole) {
    emit('add-parent', { cowId: node.parentCowId, role: node.parentRole, name: node.parentName })
    return
  }
  if (!node.isPlaceholder) emit('node-click', node.id)
}

const nodeWidth = 190
const nodeHeight = 78
const columnGap = 250
const zoom = ref(1)
const rootCow = computed(() => props.cows.find(cow => cow.id === props.cowId) || null)
const familyCount = computed(() => tree.value.nodes.filter(node => !node.isRoot && !node.isPlaceholder).length)

const changeZoom = (amount: number) => {
  zoom.value = Math.min(1.4, Math.max(0.6, Math.round((zoom.value + amount) * 10) / 10))
}

const buildParentNode = (
  child: Cow,
  relation: 'sire' | 'dam',
  depth: number,
  cowsById: Map<string, Cow>
): { node: TreeNode; parent?: Cow } => {
  const parentId = relation === 'sire' ? child.sire_id : child.dam_id
  const legacyName = relation === 'sire' ? child.sire : child.dam
  const parent = parentId ? cowsById.get(parentId) : undefined
  const relationLabel = relation === 'sire' ? 'Sire' : 'Dam'
  const role = parent ? `${relationLabel} · Generation ${depth}` : `${relationLabel} · Unlinked`
  const name = parent?.name || legacyName || `${relationLabel} not recorded`

  return {
    parent,
    node: {
      id: parent?.id || `${child.id}-${relation}-unlinked`,
      name,
      tag: parent?.is_external ? parent.external_reference : parent?.tag_id,
      externalReference: parent?.external_reference,
      breed: parent?.breed,
      isExternal: parent?.is_external,
      generation: -depth,
      role,
      isPlaceholder: !parent,
      parentCowId: parent ? undefined : child.id,
      parentRole: parent ? undefined : relation,
      parentName: !parent && legacyName ? legacyName : undefined
    }
  }
}

const buildAncestorBranches = (root: Cow, cows: Cow[], maxDepth: number) => {
  const nodes: TreeNode[] = []
  const links: TreeLink[] = []
  const cowsById = new Map(cows.map(cow => [cow.id, cow]))
  const visited = new Set([root.id])
  let frontier = [root]
  let maxAncestors = 0

  for (let depth = 1; depth <= maxDepth && frontier.length > 0; depth++) {
    const next: Cow[] = []
    for (const child of frontier) {
      for (const relation of ['sire', 'dam'] as const) {
        const branch = buildParentNode(child, relation, depth, cowsById)
        if (visited.has(branch.node.id)) continue
        visited.add(branch.node.id)
        nodes.push(branch.node)
        links.push({ source: branch.node.id, target: child.id })
        if (branch.parent) next.push(branch.parent)
        maxAncestors = depth
      }
    }
    frontier = next
  }

  return { nodes, links, maxAncestors }
}

const buildOffspringNode = (cow: Cow, generation: number): TreeNode => ({
  id: cow.id,
  name: cow.name,
  tag: cow.is_external ? cow.external_reference : cow.tag_id,
  externalReference: cow.external_reference,
  breed: cow.breed,
  generation,
  role: `Offspring · Generation ${generation}`,
  isExternal: cow.is_external
})

const buildDescendantBranches = (root: Cow, cows: Cow[], maxDepth: number) => {
  const nodes: TreeNode[] = []
  const links: TreeLink[] = []
  const visited = new Set([root.id])
  let frontier = [root]
  let maxDescendants = 0

  for (let depth = 1; depth <= maxDepth && frontier.length > 0; depth++) {
    const next: Cow[] = []
    for (const parent of frontier) {
      const offspring = cows.filter(cow => cow.sire_id === parent.id || cow.dam_id === parent.id)
      for (const child of offspring) {
        if (visited.has(child.id)) continue
        visited.add(child.id)
        nodes.push(buildOffspringNode(child, depth))
        links.push({ source: parent.id, target: child.id })
        next.push(child)
        maxDescendants = depth
      }
    }
    frontier = next
  }

  return { nodes, links, maxDescendants }
}

const buildRootNode = (cow: Cow): TreeNode => ({
  id: cow.id,
  name: cow.name,
  tag: cow.is_external ? cow.external_reference : cow.tag_id,
  externalReference: cow.external_reference,
  breed: cow.breed,
  generation: 0,
  role: 'Selected cow',
  isRoot: true,
  isExternal: cow.is_external
})

const tree = computed(() => {
  const root = rootCow.value
  if (!root) return { nodes: [], links: [], maxAncestors: 0, maxDescendants: 0 }

  const maxDepth = Math.max(1, Math.min(props.depth, 5))
  const ancestors = buildAncestorBranches(root, props.cows, maxDepth)
  const descendants = buildDescendantBranches(root, props.cows, maxDepth)
  return {
    nodes: [buildRootNode(root), ...ancestors.nodes, ...descendants.nodes],
    links: [...ancestors.links, ...descendants.links],
    maxAncestors: ancestors.maxAncestors,
    maxDescendants: descendants.maxDescendants
  }
})

const hasLinkedFamily = computed(() => tree.value.nodes.length > 1)
const hasUnlinkedParents = computed(() => tree.value.nodes.some(node => node.isPlaceholder))

const layout = computed(() => {
  const columns = new Map<number, TreeNode[]>()
  for (const node of tree.value.nodes) {
    const group = columns.get(node.generation) || []
    group.push(node)
    columns.set(node.generation, group)
  }
  const maxColumnCount = Math.max(1, ...[...columns.values()].map(group => group.length))
  const height = Math.max(400, maxColumnCount * 105 + 90)
  const rootX = 36 + tree.value.maxAncestors * columnGap
  const width = rootX + tree.value.maxDescendants * columnGap + nodeWidth + 36
  const nodes: PositionedNode[] = []
  for (const [generation, group] of columns) {
    group.forEach((node, index) => {
      const y = generation === 0 ? (height - nodeHeight) / 2 : ((index + 1) * height / (group.length + 1)) - (nodeHeight / 2)
      nodes.push({ ...node, x: rootX + generation * columnGap, y })
    })
  }
  return { width, height, rootX, nodes }
})

const positionedNodes = computed(() => layout.value.nodes)
const positionedLinks = computed(() => {
  const nodes = new Map(positionedNodes.value.map(node => [node.id, node]))
  return tree.value.links.flatMap(link => {
    const source = nodes.get(link.source)
    const target = nodes.get(link.target)
    return source && target ? [{ source, target }] : []
  })
})

const linkPath = (link: PositionedLink) => {
  const startX = link.source.x + nodeWidth
  const startY = link.source.y + nodeHeight / 2
  const endX = link.target.x
  const endY = link.target.y + nodeHeight / 2
  const controlX = (startX + endX) / 2
  return `M ${startX} ${startY} C ${controlX} ${startY}, ${controlX} ${endY}, ${endX} ${endY}`
}

const truncate = (value: string, maxLength: number) => value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value
</script>
