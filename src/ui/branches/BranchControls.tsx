import { useState } from 'react'
import { isMainBranch } from '../../document/roadmapDocument'
import { useWorkspace, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { SelectInput } from '../common/fields'
import { ForkDialog } from './ForkDialog'
import { MergeDialog } from './MergeDialog'

type OpenDialog = 'fork' | 'merge' | null

/** Switch between main and experimental branches, fork new ones and commit them back. */
export function BranchControls({ canManage }: { canManage: boolean }) {
  const { document, activeBranch } = useWorkspace()
  const { switchBranch, deleteBranch } = useWorkspaceActions()
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null)

  const branchOptions = Object.values(document.branches).map((branch) => ({
    value: branch.id,
    label: isMainBranch(branch) ? 'Main' : `⑂ ${branch.name}`,
  }))
  const onExperiment = !isMainBranch(activeBranch)

  function handleDelete() {
    if (window.confirm(`Discard the branch "${activeBranch.name}"? Its changes will be lost.`)) {
      deleteBranch(activeBranch.id)
    }
  }

  return (
    <div className={`flex items-center gap-2 rounded px-2 py-1 ${onExperiment ? 'bg-amber-100' : ''}`}>
      <div className="w-40">
        <SelectInput value={activeBranch.id} options={branchOptions} onChange={switchBranch} />
      </div>
      {canManage && (
        <Button onClick={() => setOpenDialog('fork')} title="Create an experimental copy of main">
          Fork
        </Button>
      )}
      {canManage && onExperiment && (
        <>
          <Button variant="primary" onClick={() => setOpenDialog('merge')}>
            Commit to main
          </Button>
          <Button variant="ghost" onClick={handleDelete}>
            Discard
          </Button>
        </>
      )}
      {openDialog === 'fork' && <ForkDialog onClose={() => setOpenDialog(null)} />}
      {openDialog === 'merge' && <MergeDialog branchId={activeBranch.id} onClose={() => setOpenDialog(null)} />}
    </div>
  )
}
