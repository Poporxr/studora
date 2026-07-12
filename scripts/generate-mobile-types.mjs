import fs from 'fs';
import path from 'path';

const schemaPath = path.resolve('prisma/schema.prisma');
const schema = fs.readFileSync(schemaPath, 'utf-8');

let out = `// Auto-generated mobile types\n// These types are derived from the Prisma schema and are safe to use in a mobile app (e.g. React Native/Expo).\n\n`;

// Match enums
const enumRegex = /enum\s+(\w+)\s+{([^}]+)}/g;
let match;
while ((match = enumRegex.exec(schema)) !== null) {
  const enumName = match[1];
  const enumBody = match[2]
    .trim()
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('//'))
    .map(l => `  ${l} = "${l}"`)
    .join(',\n');
  
  out += `export enum ${enumName} {\n${enumBody}\n}\n\n`;
}

// Match models
const modelRegex = /model\s+(\w+)\s+{([^}]+)}/g;
while ((match = modelRegex.exec(schema)) !== null) {
  const modelName = match[1];
  const modelBody = match[2];
  
  let fields = [];
  const lines = modelBody.split('\n');
  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith('//') || line.startsWith('@@')) continue;
    
    // Split by whitespace
    const parts = line.split(/\s+/);
    const fieldName = parts[0];
    let typeName = parts[1];
    
    if (!typeName) continue;
    
    const isArray = typeName.includes('[]');
    const isOptional = typeName.includes('?');
    
    typeName = typeName.replace('[]', '').replace('?', '');
    
    let tsType = 'string';
    if (['Int', 'Float', 'Decimal'].includes(typeName)) tsType = 'number';
    else if (typeName === 'Boolean') tsType = 'boolean';
    else if (typeName === 'DateTime') tsType = 'Date | string';
    else if (typeName === 'Json') tsType = 'any';
    else if (typeName.startsWith('Unsupported')) tsType = 'any';
    else tsType = typeName; // For Enums or Relations
    
    if (isArray) tsType += '[]';
    
    fields.push(`  ${fieldName}${isOptional ? '?' : ''}: ${tsType};`);
  }
  
  out += `export interface ${modelName} {\n${fields.join('\n')}\n}\n\n`;
}

const outPath = path.resolve('types/mobile-models.ts');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, out);

console.log('Successfully generated mobile-models.ts');
