import { useParams } from 'react-router-dom'

export default function ChildDetail() {
  const { id } = useParams()
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Child Detail</h1>
      <p className="text-muted-foreground mt-2">Child ID: {id}</p>
    </div>
  )
}
