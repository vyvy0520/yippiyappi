import Card from '../components/Card.jsx'

export default function Feed() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-3xl">Our feed</h1>
      <Card>
        <p>Shared entries will appear here in Stage 7. 💌</p>
      </Card>
    </div>
  )
}
