# Fantasy krepšinis.

- **backend/** – Java 21, Spring Boot 3, Spring Security, JPA, MySQL, Flyway
- **frontend/** – React 18, TypeScript, Vite, MUI, Axios, React Hook Form + Zod

## Ko reikia kompiuteryje

- Java 21 (JDK)
- Node.js 20 arba naujesnis
- XAMPP (MySQL ir phpMyAdmin)
- IntelliJ IDEA (backend) ir VS Code ar kita (frontend)

## Kaip paleisti

1. **Duomenų bazė**: XAMPP Control Panel paspauskite **Start** prie **MySQL** ir **Apache** (Apache reikia phpMyAdmin).
   Tik pirmą kartą: atidarykite http://localhost/phpmyadmin → skirtukas **SQL** → paleiskite:

   ```sql
   CREATE DATABASE fantasy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

   Lentelių kurti nereikia – jas sukurs backend (Flyway) pirmą kartą pasileidęs.
   Prisijungiama kaip `root` be slaptažodžio (XAMPP numatytasis). Jei jūsų root turi slaptažodį,
   įrašykite jį `backend/src/main/resources/application.yml`, bet to pakeitimo necommitinkite.

2. **Backend**: IntelliJ atidarykite aplanką `backend` (atpažins `pom.xml`) ir paleiskite `FantasyApplication`.
   Pirmą kartą IntelliJ parsisiųs bibliotekas, tai užtrunka. Paleidus Flyway pats sukuria lenteles.
   Backend veikia adresu http://localhost:8080

3. **Frontend**:

   ```
   cd frontend
   npm install
   npm run dev
   ```

   Atidarykite http://localhost:5173

### Testinės paskyros

| Prisijungimo vardas | Slaptažodis | Rolė             |
| ------------------- | ----------- | ---------------- |
| admin               | admin123    | ADMINISTRATORIUS |
| jonas               | jonas123    | IS_NAUDOTOJAS    |

Rolės stulpelio nėra: vartotojas yra administratorius, jei jo id yra lentelėje `administratorius`,
lygos administratorius – jei lentelėje `lygos_administratorius` (žr. `VartotojoRole.java`).

