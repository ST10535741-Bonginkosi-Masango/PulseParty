/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.mycompany.pulsepartybus;

/**
 *
 * @author masan
 */
import java.awt.Container;
import java.awt.FlowLayout;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JLabel;

public class PulsePartyBusGUI extends JFrame //by extending to JFrame the class becomes window//
{
    public PulsePartyBusGUI()
    {
        setTitle("Pulse Party Bus"); //the text in title bar//
        setSize(500, 500); //set the size of window width by heigtht//
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE); //by clicking on the X, the program ends, no running in background//
        setLocationRelativeTo(null); //set the window to center//
        
        
    }
}
