/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.mycompany.pulsepartybus;

/**
 *
 * @author masan
 */
import java.util.Scanner;

public class CrowdMeter 
{
    public void measureVenues()
    {
        Scanner input = new Scanner(System.in);
        
        System.out.print("How many venues would you like to measure? ");
        int numVenues = Integer.parseInt(input.nextLine());
        
        String[][] venue = new String[numVenues][2];
        
        for (int i = 0; i < numVenues; i++)
        {
            System.out.print("What is the name of venue " + (i + 1) + "? ");
            venue[i][0] = input.nextLine();
            
            System.out.print("Rating out of 100 for venue " + (i + 1) + "? ");
            venue[i][1] = input.nextLine();
        }
        
        for (int i = 0; i < numVenues; i++)

        {
    
            System.out.printf("%-20s %-10s%n", venue[i][0], venue[i][1] + "%");

        }
    }
}