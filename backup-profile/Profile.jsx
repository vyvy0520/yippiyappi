import { supabase } from '../lib/supabase.js'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

export default function Profile() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-3xl">Profile</h1>
      <Card className="flex flex-col items-center gap-4 text-center">
        <p>Your picture and settings will appear here in Stage 8. 🌷</p>
        <Button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Log out</Button>
      </Card>
    </div>
  )
}
