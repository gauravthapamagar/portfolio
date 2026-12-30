'use client'
// Listens to the game and passes on what should be heard. Footsteps come from Player.tsx.
import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { profile } from '@/content/profile'
import { useGame } from '../state/store'
import { trekker } from '../state/trekker'
import { cuesFor, flagsAt, windAt } from './rules'
import { cue, surround, turn } from './sound'

const failed = () => useGame.setState({ sound: false, message: profile.game.noSound })

export default function Listener() {
  useEffect(() => {
    const update = () => {
      const { sound, volumes } = useGame.getState()
      turn(sound && !document.hidden, volumes, failed)
    }
    update()
    // Runs inside the visitor's click, which browsers require before they allow sound
    const unsubscribe = useGame.subscribe((now, before) => {
      if (now.sound !== before.sound || now.volumes !== before.volumes) update()
      if (now.payment !== before.payment || now.bell !== before.bell) cuesFor(now, before).forEach(cue)
      // Once for each thing done at a stop: when it starts, or when its panel opens at once
      if (before.acting === null && (now.acting !== null || (now.reading && !before.reading))) cue(now.atStop === 1 ? 'pickup' : 'unfurl')
    })
    document.addEventListener('visibilitychange', update)
    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', update)
      turn(false, useGame.getState().volumes, failed)
    }
  }, [])
  useFrame(() => surround(windAt(trekker.y - 1), flagsAt(trekker.x, trekker.y, trekker.z, useGame.getState().bell !== 'quiet')))
  return null
}
