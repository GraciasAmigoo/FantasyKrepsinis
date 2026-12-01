package lt.ktu.fantasy.config;

import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import lt.ktu.fantasy.vartotojas.VartotojoRole;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth
                // Prisijungti ir registruotis gali visi
                .requestMatchers("/api/auth/**").permitAll()
                // Administratoriaus funkcijos (pvz. /api/admin/...)
                .requestMatchers("/api/admin/**").hasRole("ADMINISTRATORIUS")
                // Visa kita – tik prisijungusiems
                .anyRequest().authenticated())
            // Neprisijungusiam grąžinamas 401, o ne prisijungimo puslapis
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .logout(logout -> logout
                .logoutUrl("/api/auth/atsijungimas")
                .logoutSuccessHandler((request, response, authentication) -> response.setStatus(200)));
        return http.build();
    }

    // Kaip Spring Security randa naudotoją pagal prisijungimo vardą ir kokią rolę jam duoda
    @Bean
    public UserDetailsService userDetailsService(VartotojasRepository vartotojai, VartotojoRole vartotojoRole) {
        return prisijungimoVardas -> vartotojai.findByPrisijungimoVardas(prisijungimoVardas)
            .map(v -> User.withUsername(v.getPrisijungimoVardas())
                .password(v.getSlaptazodis())
                .roles(vartotojoRole.nustatyti(v))
                .build())
            .orElseThrow(() -> new UsernameNotFoundException(prisijungimoVardas));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
