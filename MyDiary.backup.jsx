import Card from '../components/Card.jsx'

export default function MyDiary() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-3xl">My diary</h1>
      <Card>
        <p>Your saved days will appear here in Stage 6. 📔</p>
      </Card>
    </div>
  )
}
