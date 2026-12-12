// Built-in parks and the interactive maker use the same mesh and codec.
// Published maps use zlib. Locally made maps can use raw blocks without it.
import { deflateSync } from 'node:zlib';
import { Park as PortablePark } from '../../docs/park-kit.js';
export { linear, normal } from '../../docs/park-kit.js';
export class Park extends PortablePark {
  encode() {
    return super.encode(bytes => deflateSync(bytes, {level:9}));
  }
}
