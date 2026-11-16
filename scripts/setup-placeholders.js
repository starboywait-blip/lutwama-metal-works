import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const targetDir = path.resolve(__dirname, '../public/images/products');

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// Write a README.md inside public/images/products/ explaining to the user how to drop real photos
const readmeContent = `# Lutwama Metal Works - Product Photos Directory

Drop your real workshop and installation photographs into this folder using these exact filenames:

- gate-1.jpg         -> Double-Leaf Sliding Security Gate
- door-1.jpg         -> Reinforced Steel Front Security Door
- window-1.jpg       -> Modern Geometric Window Burglar Proofing Grill
- dining-table-1.jpg -> Metallic 6-Seater Dining Table
- desk-1.jpg         -> Heavy-Duty Office & Study Metallic Desk
- chairs-1.jpg       -> Modern Metallic Dining / Café Chairs
- railing-1.jpg      -> Wrought Iron & Mild Steel Staircase Railing
- trusses-1.jpg      -> Custom Steel Roof Trusses
- car-shade-1.jpg    -> 2-Car Heavy-Duty Steel Car Shade / Canopy
- container-1.jpg    -> Modified Commercial Container Stall / Office
- tank-stand-1.jpg   -> Elevated Water Tank Steel Stand

### Automatic Display:
The website has built-in smart fallback styling. When you paste your real JPEG/PNG photos here with these names, the website will automatically load and display your real photos immediately!
`;

fs.writeFileSync(path.join(targetDir, 'README.txt'), readmeContent);
console.log('Product image directory initialized successfully at:', targetDir);
