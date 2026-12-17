import { Button } from '../common/Button'

interface FormActionsProps {
  isNew: boolean
  onDelete?(): void
}

/** Save (or Create) button, plus Delete for existing items. */
export function FormActions({ isNew, onDelete }: FormActionsProps) {
  return (
    <div className="flex justify-between gap-2 pt-2">
      <Button type="submit" variant="primary">
        {isNew ? 'Create' : 'Save'}
      </Button>
      {!isNew && onDelete && (
        <Button variant="danger" onClick={onDelete}>
          Delete
        </Button>
      )}
    </div>
  )
}
