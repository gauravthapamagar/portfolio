import { Vector3 } from 'three'

/** The middle of the trekker's body, about 1 m above the feet. Player writes it every frame; stops only read it. */
export const trekker = new Vector3()
/** Motion blur, 0 to 1. Player sets it in a run and in the bell sweep, and Finish draws it. */
export const shutter = { value: 0 }
