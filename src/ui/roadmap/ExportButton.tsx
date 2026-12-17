import { exportFileName, exportToJson } from '../../exchange/exportRoadmap'
import { useWorkspace } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { downloadTextFile } from '../common/downloadFile'

export function ExportButton() {
  const { document } = useWorkspace()

  function handleExport() {
    const now = new Date().toISOString()
    downloadTextFile(exportFileName(document, now), exportToJson(document, now))
  }

  return (
    <Button onClick={handleExport} title="Download this roadmap, its branches and history as a JSON file">
      Export
    </Button>
  )
}
