import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import type { DeliverableFile } from '../shared/types.ts';

// Locally the bundle sits next to the project root; in a deployed Netlify Function it is
// shipped as an included file under the function's working directory.
const BUNDLE_ROOT =
  [process.cwd(), process.env.LAMBDA_TASK_ROOT, '/var/task']
    .filter((dir): dir is string => Boolean(dir))
    .map((dir) => path.resolve(dir, 'rto-java-esp32-bundle'))
    .find((dir) => fs.existsSync(dir)) ?? path.resolve(process.cwd(), 'rto-java-esp32-bundle');

function classifyFile(relPath: string): Omit<DeliverableFile, 'content'> {
  const normalized = relPath.replace(/\\/g, '/');
  const fileName = path.basename(normalized);

  if (normalized === 'pom.xml') {
    return {
      path: normalized,
      category: 'maven',
      language: 'xml',
      title: 'Maven Build Configuration (pom.xml)',
      description: 'Java 17 compiler config, MySQL Connector/J, jSerialComm, jBCrypt, and JUnit 5 dependencies.',
    };
  }
  if (normalized.endsWith('.sql')) {
    return {
      path: normalized,
      category: 'sql',
      language: 'sql',
      title: `MySQL 8 Schema & Seed Data (${fileName})`,
      description: 'Normalized 6-table rto_management schema with PKs, FKs, unique indexes, and sample records.',
    };
  }
  if (normalized.endsWith('.ino')) {
    return {
      path: normalized,
      category: 'firmware',
      language: 'cpp',
      title: `ESP32 RC522 Gate Firmware (${fileName})`,
      description: 'Arduino C++ firmware driving MFRC522 SPI reader, 16x2 I2C LCD, LEDs, buzzer, and serial protocol.',
    };
  }
  if (normalized.endsWith('.md')) {
    return {
      path: normalized,
      category: 'docs',
      language: 'markdown',
      title: fileName.replace('.md', '').replace(/_/g, ' '),
      description: 'Technical architecture, hardware pinout wiring, and setup/testing procedures.',
    };
  }
  if (normalized.endsWith('.properties.example')) {
    return {
      path: normalized,
      category: 'java',
      language: 'properties',
      title: 'JDBC Configuration Template',
      description: 'Sample database connection configuration template.',
    };
  }
  return {
    path: normalized,
    category: 'java',
    language: 'java',
    title: fileName,
    description: `Java source module: ${normalized}`,
  };
}

function collectFiles(dir: string, acc: string[]): void {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.resolve(dir, entry.name);
    if (!fullPath.startsWith(BUNDLE_ROOT + path.sep)) {
      continue;
    }
    if (entry.isDirectory()) {
      collectFiles(fullPath, acc);
    } else if (entry.isFile()) {
      acc.push(fullPath);
    }
  }
}

export function listDeliverableFiles(): DeliverableFile[] {
  const paths: string[] = [];
  collectFiles(BUNDLE_ROOT, paths);
  paths.sort();

  return paths.map((absPath) => {
    const relPath = path.relative(BUNDLE_ROOT, absPath).replace(/\\/g, '/');
    const meta = classifyFile(relPath);
    const content = fs.readFileSync(absPath, 'utf-8');
    return {
      ...meta,
      content,
    };
  });
}

export async function buildDeliverablesZip(): Promise<Buffer> {
  const zip = new JSZip();
  const rootFolder = zip.folder('smart-rto-java-esp32');
  const files = listDeliverableFiles();

  for (const file of files) {
    rootFolder?.file(file.path, file.content);
  }

  return await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
