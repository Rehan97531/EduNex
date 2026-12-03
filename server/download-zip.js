import { crc32 } from 'node:zlib';
export function makeZip(items) {
  const local = [], central = [];
  let offset=0, directorySize=0;
  for (const {path,bytes} of items) {
    const name=Buffer.from(path), checksum=crc32(bytes);
    const head=Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50);
    head.writeUInt16LE(20,4);
    head.writeUInt16LE(0x800,6);
    head.writeUInt32LE(checksum,14);
    head.writeUInt32LE(bytes.length,18);
    head.writeUInt32LE(bytes.length,22);
    head.writeUInt16LE(name.length,26);
    local.push(head,name,bytes);
    const entry=Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20,4);
    head.copy(entry,6,4,28);
    entry.writeUInt32LE(offset,42);
    central.push(entry,name);
    directorySize+=entry.length+name.length;
    offset+=head.length+name.length+bytes.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(items.length,8);
  end.writeUInt16LE(items.length,10);
  end.writeUInt32LE(directorySize,12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,...central,end],offset+directorySize+end.length);
}
