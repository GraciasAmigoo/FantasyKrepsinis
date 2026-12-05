package lt.ktu.fantasy.vartotojas;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class BlokavimoPerejimas implements HandlerInterceptor {

    private final JdbcTemplate jdbc;

    public BlokavimoPerejimas(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws Exception {
        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) return true;

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken)
            return true;

        Integer uzblokuotas = jdbc.queryForObject(
                "SELECT COUNT(*) FROM vartotojo_bausme b " +
                        "JOIN vartotojas v ON v.id_Vartotojas = b.fk_Vartotojasid_Vartotojas " +
                        "WHERE v.Prisijungimo_vardas = ? AND b.Tipas = 'BLOKAVIMAS' AND b.Atsauktas = 0 " +
                        "AND (b.Pabaiga IS NULL OR b.Pabaiga > NOW())",
                Integer.class, auth.getName());

        if (uzblokuotas == null || uzblokuotas == 0) return true;

        res.setStatus(HttpServletResponse.SC_FORBIDDEN);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"message\":\"Paskyra užblokuota\",\"kodas\":\"UZBLOKUOTAS\"}");
        return false;
    }
}